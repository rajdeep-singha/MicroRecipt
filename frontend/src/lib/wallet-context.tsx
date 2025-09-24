"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Aptos, AptosConfig, Network, AccountAddress } from '@aptos-labs/ts-sdk';

interface Account {
  accountAddress: AccountAddress;
}

interface WalletContextType {
  account: Account | null;
  connected: boolean;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  signAndSubmitTransaction: (transaction: unknown) => Promise<unknown>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};

interface WalletProviderProps {
  children: ReactNode;
}

interface PetraWallet {
  connect: () => Promise<{
    address: string;
    publicKey: string;
  }>;
  disconnect: () => Promise<void>;
  isConnected: () => Promise<boolean>;
  signAndSubmitTransaction: (transaction: unknown) => Promise<unknown>;
  network: () => Promise<string>;
}

declare global {
  interface Window {
    aptos?: PetraWallet;
  }
}

const aptos = new Aptos(new AptosConfig({ network: Network.DEVNET }));

export const WalletProvider: React.FC<WalletProviderProps> = ({ children }) => {
  const [account, setAccount] = useState<Account | null>(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    if (typeof window !== 'undefined' && window.aptos) {
      try {
        const isConnected = await window.aptos.isConnected();
        if (isConnected) {
          const response = await window.aptos.connect();
          const account: Account = {
            accountAddress: AccountAddress.fromString(response.address),
          };
          setAccount(account);
          setConnected(true);
        }
      } catch (error) {
        console.log('No existing connection');
      }
    }
  };

  const connect = async () => {
    if (typeof window === 'undefined' || !window.aptos) {
      throw new Error('Petra wallet not found! Please install Petra wallet extension.');
    }

    try {
      setConnecting(true);
      const response = await window.aptos.connect();
      const account: Account = {
        accountAddress: AccountAddress.fromString(response.address),
      };
      setAccount(account);
      setConnected(true);
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      throw error;
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = async () => {
    if (typeof window !== 'undefined' && window.aptos) {
      try {
        await window.aptos.disconnect();
      } catch (error) {
        console.error('Failed to disconnect:', error);
      }
    }
    setAccount(null);
    setConnected(false);
  };

  const signAndSubmitTransaction = async (transaction: unknown) => {
    if (typeof window === 'undefined' || !window.aptos) {
      throw new Error('Petra wallet not found!');
    }

    if (!connected || !account) {
      throw new Error('Wallet not connected!');
    }

    try {
      const response = await window.aptos.signAndSubmitTransaction(transaction);
      return response;
    } catch (error) {
      console.error('Transaction failed:', error);
      throw error;
    }
  };

  const value: WalletContextType = {
    account,
    connected,
    connecting,
    connect,
    disconnect,
    signAndSubmitTransaction,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};