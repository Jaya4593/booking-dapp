module oyo_addr::oyo_booking {
    use std::error;
    use std::option::{Self, Option};
    use std::signer;
    use std::vector;

    use aptos_framework::coin;
    use aptos_framework::aptos_coin::AptosCoin;
    use aptos_std::string::{Self, String};
    use aptos_std::table::{Self, Table};

    const E_PLATFORM_ALREADY_INIT: u64 = 1;
    const E_PLATFORM_NOT_INIT: u64 = 2;
    const E_NOT_OWNER: u64 = 3;
    const E_ROOM_NOT_FOUND: u64 = 4;
    const E_BOOKING_NOT_FOUND: u64 = 5;
    const E_ROOM_NOT_AVAILABLE: u64 = 6;
    const E_OVERLAP: u64 = 7;
    const E_INVALID_RANGE: u64 = 8;
    const E_BAD_STATUS: u64 = 9;
    const E_NOT_CUSTOMER: u64 = 10;

    /// BookingStatus: 0 = Booked (escrowed), 1 = Cancelled (refunded), 2 = Completed (settled)
    const STATUS_BOOKED: u8 = 0;
    const STATUS_CANCELLED: u8 = 1;
    const STATUS_COMPLETED: u8 = 2;

    /// A room listing (metadata minimal, extend off-chain via URI)
    struct Room has store, drop, copy {
        id: u64,
        owner: address,
        hotel_name: String,
        location: String,
        price_per_night: u64,
        available: bool,
        metadata_uri: String,
    }

    /// Booking holds escrowed APT until completion/refund
    struct Booking has store, drop, copy {
        id: u64,
        room_id: u64,
        customer: address,
        check_in: u64,      // inclusive timestamp (seconds)
        check_out: u64,     // exclusive timestamp (seconds)
        status: u8,
        escrow_amount: u64, // store amount instead of coin for copyability
    }

    /// Global platform registry (singleton under deployer)
    struct Platform has key {
        admin: address,
        next_room_id: u64,
        next_booking_id: u64,
        rooms: Table<u64, Room>,
        bookings: Table<u64, Booking>,
        rooms_by_owner: Table<address, vector<u64>>,
        bookings_by_user: Table<address, vector<u64>>,
        bookings_by_room: Table<u64, vector<u64>>,
        escrow_balance: coin::Coin<AptosCoin>, // centralized escrow
    }

    /// Initialize once by the deployer
    public entry fun init(admin: &signer) {
        let admin_addr = signer::address_of(admin);
        assert!(!exists<Platform>(admin_addr), E_PLATFORM_ALREADY_INIT);
        move_to(
            admin,
            Platform {
                admin: admin_addr,
                next_room_id: 1,
                next_booking_id: 1,
                rooms: table::new<u64, Room>(),
                bookings: table::new<u64, Booking>(),
                rooms_by_owner: table::new<address, vector<u64>>(),
                bookings_by_user: table::new<address, vector<u64>>(),
                bookings_by_room: table::new<u64, vector<u64>>(),
                escrow_balance: coin::zero<AptosCoin>(),
            }
        );
    }

    /*************** Room Management ***************/
    public entry fun add_room(
        owner: &signer,
        hotel_name: String,
        location: String,
        price_per_night: u64,
        metadata_uri: String
    ) acquires Platform {
        let plat = borrow_global_mut<Platform>(platform_addr());
        let id = plat.next_room_id;
        plat.next_room_id = id + 1;

        let room = Room {
            id,
            owner: signer::address_of(owner),
            hotel_name,
            location,
            price_per_night,
            available: true,
            metadata_uri,
        };
        table::add(&mut plat.rooms, id, room);

        let o = signer::address_of(owner);
        let list = get_or_init_vec_by_addr(&mut plat.rooms_by_owner, o);
        vector::push_back(list, id);

        // init per-room booking vector
        table::add(&mut plat.bookings_by_room, id, vector::empty<u64>());
    }

    public entry fun update_room_price(owner: &signer, room_id: u64, new_price: u64) acquires Platform {
        let plat = borrow_global_mut<Platform>(platform_addr());
        assert!(table::contains(&plat.rooms, room_id), E_ROOM_NOT_FOUND);
        let r = table::borrow_mut(&mut plat.rooms, room_id);
        assert!(r.owner == signer::address_of(owner), E_NOT_OWNER);
        r.price_per_night = new_price;
    }

    public entry fun set_room_availability(owner: &signer, room_id: u64, available: bool) acquires Platform {
        let plat = borrow_global_mut<Platform>(platform_addr());
        assert!(table::contains(&plat.rooms, room_id), E_ROOM_NOT_FOUND);
        let r = table::borrow_mut(&mut plat.rooms, room_id);
        assert!(r.owner == signer::address_of(owner), E_NOT_OWNER);
        r.available = available;
    }

    /*************** Booking ***************/
    public entry fun book_room(
        user: &signer,
        room_id: u64,
        check_in: u64,
        check_out: u64
    ) acquires Platform {
        let plat = borrow_global_mut<Platform>(platform_addr());
        assert!(table::contains(&plat.rooms, room_id), E_ROOM_NOT_FOUND);
        let r = table::borrow(&plat.rooms, room_id);
        assert!(r.available, E_ROOM_NOT_AVAILABLE);
        assert!(check_out > check_in, E_INVALID_RANGE);

        // overlap check with ACTIVE (booked) bookings
        let room_bookings = table::borrow(&plat.bookings_by_room, room_id);
        let i = 0;
        let n = vector::length(room_bookings);
        while (i < n) {
            let bid = *vector::borrow(room_bookings, i);
            let b = table::borrow(&plat.bookings, bid);
            if (b.status == STATUS_BOOKED && overlaps(check_in, check_out, b.check_in, b.check_out)) {
                abort E_OVERLAP
            };
            i = i + 1;
        };

        // nights = ceil((check_out - check_in)/86400). For simplicity, require exact multiples of 86400 or user picks nights off-chain.
        let nights = ((check_out - check_in) + 86399) / 86400;
        let amount = r.price_per_night * nights;

        // withdraw from user into platform escrow
        let payment = coin::withdraw<AptosCoin>(user, amount);
        coin::merge(&mut plat.escrow_balance, payment);

        let id = plat.next_booking_id;
        plat.next_booking_id = id + 1;

        let booking = Booking {
            id,
            room_id,
            customer: signer::address_of(user),
            check_in,
            check_out,
            status: STATUS_BOOKED,
            escrow_amount: amount,
        };
        table::add(&mut plat.bookings, id, booking);

        // index
        let u = signer::address_of(user);
        let ub = get_or_init_vec_by_addr(&mut plat.bookings_by_user, u);
        vector::push_back(ub, id);
        
        let room_bookings_mut = table::borrow_mut(&mut plat.bookings_by_room, room_id);
        vector::push_back(room_bookings_mut, id);
    }

    public entry fun cancel_booking(user: &signer, booking_id: u64) acquires Platform {
        let plat = borrow_global_mut<Platform>(platform_addr());
        assert!(table::contains(&plat.bookings, booking_id), E_BOOKING_NOT_FOUND);
        let b = table::borrow_mut(&mut plat.bookings, booking_id);
        assert!(b.status == STATUS_BOOKED, E_BAD_STATUS);
        assert!(b.customer == signer::address_of(user), E_NOT_CUSTOMER);

        // refund to customer
        let refund = coin::extract(&mut plat.escrow_balance, b.escrow_amount);
        coin::deposit<AptosCoin>(b.customer, refund);

        b.status = STATUS_CANCELLED;
        b.escrow_amount = 0; // clear escrow amount
    }

    /// Owner confirms the guest has stayed; escrow is settled to owner
    public entry fun confirm_stay(owner: &signer, booking_id: u64) acquires Platform {
        let plat = borrow_global_mut<Platform>(platform_addr());
        assert!(table::contains(&plat.bookings, booking_id), E_BOOKING_NOT_FOUND);
        let b = table::borrow_mut(&mut plat.bookings, booking_id);
        assert!(b.status == STATUS_BOOKED, E_BAD_STATUS);

        let room = table::borrow(&plat.rooms, b.room_id);
        assert!(room.owner == signer::address_of(owner), E_NOT_OWNER);

        let payout = coin::extract(&mut plat.escrow_balance, b.escrow_amount);
        coin::deposit<AptosCoin>(room.owner, payout);
        
        b.status = STATUS_COMPLETED;
        b.escrow_amount = 0; // clear escrow amount
    }

    /*************** View (helpers) ***************/
    #[view]
    public fun get_room(room_id: u64): Room acquires Platform {
        let plat = borrow_global<Platform>(platform_addr());
        assert!(table::contains(&plat.rooms, room_id), E_ROOM_NOT_FOUND);
        *table::borrow(&plat.rooms, room_id)
    }

    #[view]
    public fun get_booking(booking_id: u64): Booking acquires Platform {
        let plat = borrow_global<Platform>(platform_addr());
        assert!(table::contains(&plat.bookings, booking_id), E_BOOKING_NOT_FOUND);
        *table::borrow(&plat.bookings, booking_id)
    }

    #[view]
    public fun get_rooms_by_owner(owner: address): vector<u64> acquires Platform {
        let plat = borrow_global<Platform>(platform_addr());
        if (table::contains(&plat.rooms_by_owner, owner)) {
            *table::borrow(&plat.rooms_by_owner, owner)
        } else {
            vector::empty<u64>()
        }
    }

    #[view]
    public fun get_bookings_by_user(user: address): vector<u64> acquires Platform {
        let plat = borrow_global<Platform>(platform_addr());
        if (table::contains(&plat.bookings_by_user, user)) {
            *table::borrow(&plat.bookings_by_user, user)
        } else {
            vector::empty<u64>()
        }
    }

    #[view]
    public fun get_bookings_by_room(room_id: u64): vector<u64> acquires Platform {
        let plat = borrow_global<Platform>(platform_addr());
        if (table::contains(&plat.bookings_by_room, room_id)) {
            *table::borrow(&plat.bookings_by_room, room_id)
        } else {
            vector::empty<u64>()
        }
    }

    /*************** Internal utils ***************/
    fun overlaps(a1: u64, a2: u64, b1: u64, b2: u64): bool {
        !(a2 <= b1 || b2 <= a1)
    }

    fun platform_addr(): address {
        @oyo_addr
    }

    fun get_or_init_vec_by_addr<T: store>(t: &mut Table<address, vector<T>>, key: address): &mut vector<T> {
        if (!table::contains(t, key)) {
            table::add(t, key, vector::empty<T>());
        };
        table::borrow_mut(t, key)
    }
}