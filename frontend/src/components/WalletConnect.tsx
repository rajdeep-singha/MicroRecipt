"use client";

import React from 'react';
import { useWallet } from "../lib/wallet-context";
import { Wallet, LogOut } from 'lucide-react';

export function WalletConnect() {
  const { account, connected, disconnect, connect, connecting } = useWallet();

  if (connected && account) {
    return (
      <div className="flex items-center gap-4">
        <div className="text-sm">
          <div className="font-medium text-green-600">Connected</div>
          <div className="text-gray-500 font-mono text-xs">
            {account.accountAddress.toString().slice(0, 6)}...{account.accountAddress.toString().slice(-4)}
          </div>
        </div>
        <button
          onClick={disconnect}
          className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
        >
          <LogOut size={16} />
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lg font-semibold">Connect Your Wallet</h3>
      <button
        onClick={connect}
        disabled={connecting}
        className="flex items-center gap-3 p-4 border border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors disabled:opacity-50"
      >
        <Wallet size={32} className="text-blue-600" />
        <div className="text-left">
          <div className="font-medium">Petra Wallet</div>
          <div className="text-sm text-gray-500">
            {connecting ? 'Connecting...' : 'Connect to Petra Wallet'}
          </div>
        </div>
      </button>
      <p className="text-xs text-gray-500 text-center">
        Make sure you have Petra wallet extension installed
      </p>
    </div>
  );
}