// App.jsx
import React from 'react';
import { PetraWallet } from "petra-plugin-wallet-adapter";
import { AptosWalletAdapterProvider } from "@aptos-labs/wallet-adapter-react";
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './navbar';
import Home from './Home';
import RoomDetails from './RoomDetails';
import MyBookings from './MyBookings';
import OwnerDashboard from './OwnerDashboard';
import { RoomProvider } from './RoomContext';
import { BookingProvider } from './BookingContext';

const wallets = [new PetraWallet()];

function App() {
  return (
    <AptosWalletAdapterProvider plugins={wallets} autoConnect={true}>
      <RoomProvider>
        <BookingProvider>
          <Router>
            <div className="min-h-screen bg-gray-50">
              <Navbar />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/room/:id" element={<RoomDetails />} />
                <Route path="/my-bookings" element={<MyBookings />} />
                <Route path="/owner-dashboard" element={<OwnerDashboard />} />
              </Routes>
            </div>
          </Router>
        </BookingProvider>
      </RoomProvider>
    </AptosWalletAdapterProvider>
  );
}

export default App;