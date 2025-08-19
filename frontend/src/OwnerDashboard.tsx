// pages/OwnerDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import { useRoom } from '../context/RoomContext';
import RoomForm from '../components/RoomForm';

const OwnerDashboard = () => {
  const { account, connected } = useWallet();
  const { rooms, loading, fetchOwnerRooms, earnings } = useRoom();
  const [showForm, setShowForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);

  useEffect(() => {
    if (connected && account) {
      fetchOwnerRooms(account.address);
    }
  }, [connected, account]);

  const handleEditRoom = (room) => {
    setEditingRoom(room);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingRoom(null);
  };

  if (!connected) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Owner Dashboard</h1>
          <p className="text-gray-600">Please connect your wallet to access the owner dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Owner Dashboard</h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-md text-sm font-medium"
        >
          Add New Room
        </button>
      </div>

      {/* Earnings Summary */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Earnings Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-indigo-50 p-4 rounded-lg">
            <p className="text-sm text-indigo-600">Total Earnings</p>
            <p className="text-2xl font-bold text-indigo-800">{earnings.total} APT</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-sm text-green-600">Available for Withdrawal</p>
            <p className="text-2xl font-bold text-green-800">{earnings.available} APT</p>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <p className="text-sm text-purple-600">Total Bookings</p>
            <p className="text-2xl font-bold text-purple-800">{earnings.bookings}</p>
          </div>
        </div>
        <button className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-md text-sm font-medium">
          Withdraw Earnings
        </button>
      </div>

      {/* Rooms List */}
      <div>
        <h2 className="text-xl font-semibold text-gray-800 mb-4">My Rooms</h2>
        
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        ) : rooms.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">You haven't listed any rooms yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <div key={room.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="h-48 bg-gray-200 overflow-hidden">
                  <img
                    src={room.imageUrl || 'https://via.placeholder.com/300x200?text=Hotel+Room'}
                    alt={room.hotel_name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <h3 className="text-lg font-semibold text-gray-800">{room.hotel_name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{room.location}</p>
                  <div className="flex items-center mt-2">
                    <span className="text-indigo-600 font-bold">{room.price_per_night} APT</span>
                    <span className="text-sm text-gray-500 ml-1">per night</span>
                  </div>
                  <div className="mt-4 flex justify-between items-center">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        room.available
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {room.available ? 'Available' : 'Booked'}
                    </span>
                    <button
                      onClick={() => handleEditRoom(room)}
                      className="text-indigo-600 hover:text-indigo-800 font-medium text-sm"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Room Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <RoomForm room={editingRoom} onClose={handleCloseForm} />
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;