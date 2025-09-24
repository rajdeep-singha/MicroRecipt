"use client";

import React, { useEffect, useState } from 'react';
import { useWallet } from "@/lib/wallet-context";
import { useRouter } from 'next/navigation';
import { Aptos, AptosConfig, Network } from "@aptos-labs/ts-sdk";
import { MODULE_ADDRESS } from '@/lib/wallet';
import { Receipt, UserPlus, Loader2, CheckCircle, Sparkles } from 'lucide-react';
import { RegistrationCheck } from '@/components/RegistrationCheck';

const aptos = new Aptos(new AptosConfig({ network: Network.DEVNET }));

export default function RegisterPage() {
  const { connected, account, signAndSubmitTransaction } = useWallet();
  const router = useRouter();
  const [isRegistering, setIsRegistering] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [error, setError] = useState('');

  // Check if user is already registered
  useEffect(() => {
    if (!connected || !account) {
      // Don't redirect back to home, stay on register page to show wallet connection
      setIsChecking(false);
      return;
    }

    checkUserRegistration();
  }, [connected, account]);

  const checkUserRegistration = async () => {
    if (!account || !account.accountAddress) return;
    
    try {
      setIsChecking(true);
      // Try to get user profile to check if already registered
      const userProfile = await aptos.view({
        payload: {
          function: `${MODULE_ADDRESS}::receipt_core::get_user_profile` as `${string}::${string}::${string}`,
          functionArguments: [account.accountAddress.toString()],
        }
      });
      
      if (userProfile && userProfile.length > 0) {
        console.log('User already registered, redirecting to dashboard');
        setIsRegistered(true);
        // Immediate redirect to dashboard if already registered
        router.push('/dashboard');
        return;
      }
    } catch (error) {
      console.log('User not registered yet:', error);
      // User not registered yet, which is expected
      setIsRegistered(false);
    } finally {
      setIsChecking(false);
    }
  };

  const handleRegisterUser = async () => {
    if (!account || !signAndSubmitTransaction) return;

    try {
      setIsRegistering(true);
      setError('');

      const transaction = {
        function: `${MODULE_ADDRESS}::receipt_core::register_user`,
        arguments: [],
        type_arguments: [],
      };

      const response = await signAndSubmitTransaction(transaction) as { hash: string };
      console.log('Registration transaction:', response);

      // Wait for transaction to be processed
      await aptos.waitForTransaction({ transactionHash: response.hash });
      
      setIsRegistered(true);
      setTimeout(() => router.push('/dashboard'), 2000);
      
    } catch (error: unknown) {
      console.error('Registration error:', error);
      
      // Check if user is already registered
      if (error instanceof Error && error.message && error.message.includes('E_ALREADY_INITIALIZED')) {
        setIsRegistered(true);
        setTimeout(() => router.push('/dashboard'), 2000);
        return;
      }
      
      setError('Failed to register. Please try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  if (!connected || !account) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Redirecting...</p>
        </div>
      </div>
    );
  }

  if (isChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-xl text-gray-600">Checking registration status...</p>
        </div>
      </div>
    );
  }

  if (isRegistered) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl p-8 border border-cyan-100 shadow-cyan-500/10 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
            <CheckCircle className="text-white" size={36} />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Welcome to Aptos Receipts! 🎉</h2>
          <p className="text-gray-600 mb-8 text-lg">Your account has been successfully registered. Redirecting to dashboard...</p>
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-50/30 to-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNlNmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=')] opacity-40"></div>
      </div>

      {/* Header */}
      <header className="relative border-b border-cyan-100 bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/25">
              <Receipt className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Aptos Receipts
              </h1>
              <p className="text-xs text-cyan-600 font-medium">Registration</p>
            </div>
          </div>
        </div>
      </header>

      {/* Registration Section */}
      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <RegistrationCheck />
      </main>
    </div>
  );
}