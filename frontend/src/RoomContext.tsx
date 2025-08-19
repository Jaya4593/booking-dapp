// context/RoomContext.jsx
import React, { createContext, useContext, useState } from 'react';

const RoomContext = createContext();

export const useRoom = () => {
  const context = useContext(RoomContext);
  if (!context) {
    throw new Error('useRoom must be used within a RoomProvider');
  }
  return context;
};

// Mock data for demonstration
const mockRooms = [
  {
    id: 1,
    owner: '0x123',
    hotel_name: 'Grand Hotel',
    location: 'New York, NY',
    price_per_night: 150,
    available: true,
    description: 'A luxurious hotel in the heart of Manhattan',
    amenities: ['WiFi', 'Parking', 'Breakfast', 'Pool'],
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 2,
    owner: '0x123',
    hotel_name: 'Beach Resort',
    location: 'Miami, FL',
    price_per_night: 200,
    available: true,
    description: 'A beautiful beachfront property with ocean views',
    amenities: ['WiFi', 'Pool', 'Spa', 'Restaurant'],
    imageUrl: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 3,
    owner: '0x456',
    hotel_name: 'Mountain Lodge',
    location: 'Aspen, CO',
    price_per_night: 180,
    available: false,
    description: 'A cozy lodge with stunning mountain views',
    amenities: ['WiFi', 'Fireplace', 'Breakfast', 'Hiking'],
    imageUrl: 'https://images.unsplash.com/photo-1586375300773-8384e3e4916f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
  }
];

export const RoomProvider = ({ children }) => {
  const [rooms, setRooms] = useState(mockRooms);
  const [loading, setLoading] = useState(false);
  const [earnings] = useState({
    total: 2450,
    available: 1200,
    bookings: 18
  });

  const fetchRooms = async () => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLoading(false);
  };

  const fetchOwnerRooms = async (ownerAddress) => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLoading(false);
  };

  const getRoom = async (id) => {
    return rooms.find(room => room.id === id);
  };

  const addRoom = async (roomData) => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    const newRoom = {
      id: Math.max(...rooms.map(r => r.id)) + 1,
      owner: '0x123', // This would come from the connected wallet
      available: true,
      ...roomData
    };
    setRooms([...rooms, newRoom]);
    setLoading(false);
  };

  const updateRoom = async (id, roomData) => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setRooms(rooms.map(room => 
      room.id === id ? { ...room, ...roomData } : room
    ));
    setLoading(false);
  };

  const value = {
    rooms,
    loading,
    earnings,
    fetchRooms,
    fetchOwnerRooms,
    getRoom,
    addRoom,
    updateRoom
  };

  return (
    <RoomContext.Provider value={value}>
      {children}
    </RoomContext.Provider>
  );
};