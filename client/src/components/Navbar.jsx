import React from 'react';

export default function Navbar() {
  return (
    <nav className="bg-gray-900 text-gray-100 px-6 py-4 shadow-lg">
      <div className="flex items-center justify-between max-w-6xl mx-auto">
        <h1 className="text-xl font-semibold text-blue-400">News Dashboard</h1>
        <div className="space-x-4">
          <button className="px-3 py-1 hover:bg-gray-800 rounded">Home</button>
          <button className="px-3 py-1 hover:bg-gray-800 rounded">Settings</button>
        </div>
      </div>
    </nav>
  );
}
