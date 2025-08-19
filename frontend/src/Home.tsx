// pages/Home.jsx
import React, { useState, useEffect } from 'react';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import RoomCard from '../components/RoomCard';
import { useRoom } from '../context/RoomContext';

const Home = () => {
  const { connected } = useWallet();
  const { rooms, loading, fetchRooms } = useRoom();
  const [searchTerm, setSearchTerm] = useState('');
  const [priceRange, setPriceRange] = useState([0, 1000]);
  const [filteredRooms, setFilteredRooms] = useState([]);

  useEffect(() => {
    fetchRooms();
  }, []);

  useEffect(() => {
    let result = rooms;
    
    // Apply search filter
    if (searchTerm) {
      result = result.filter(room => 
        room.hotel_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        room.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Apply price filter
    result = result.filter(room => 
      room.price_per_night >= priceRange[0] && 
      room.price_per_night <= priceRange[1]
    );
    
    setFilteredRooms(result);
  }, [rooms, searchTerm, priceRange]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Find Your Perfect Stay</h1>
        <p className="text-gray-600 mt-2">
          Book rooms securely on the Aptos blockchain
        </p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700">
              Search
            </label>
            <input
              type="text"
              id="search"
              placeholder="Search by hotel or location"
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="price" className="block text-sm font-medium text-gray-700">
              Price Range: {priceRange[0]} - {priceRange[1]} APT
            </label>
            <div className="flex space-x-2 items-center mt-1">
              <input
                type="range"
                id="price"
                min="0"
                max="1000"
                step="10"
                className="w-full"
                value={priceRange[1]}
                onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
              />
            </div>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setPriceRange([0, 1000]);
              }}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 py-2 px-4 rounded-md"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Rooms Grid */}
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        </div>
      ) : (
        <>
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Available Rooms ({filteredRooms.length})
          </h2>
          
          {filteredRooms.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-600">No rooms found matching your criteria.</p>
              {!connected && (
                <p className="text-gray-600 mt-2">
                  Connect your wallet to see all available rooms.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredRooms.map((room) => (
                <RoomCard key={room.id} room={room} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Home;