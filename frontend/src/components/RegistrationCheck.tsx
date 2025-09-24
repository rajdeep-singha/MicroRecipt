"use client";

import React, { useState } from 'react';
import { useWallet } from "../lib/wallet-context";
import { useRouter } from 'next/navigation';
import { aptos, CONTRACT_FUNCTIONS, MODULE_ADDRESS } from '@/lib/aptos';
import { UserPlus, Loader2, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';

export function RegistrationCheck() {
  const { account, signAndSubmitTransaction } = useWallet();
  const router = useRouter();
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleRegister = async () => {
    if (!account || !signAndSubmitTransaction) return;

    try {
      setIsRegistering(true);
      setError('');

      console.log('Attempting to register user...');

      const transaction = {
        function: `${MODULE_ADDRESS}::receipt_core::register_user`,
        arguments: [],
        type_arguments: [],
      };

      const response = await signAndSubmitTransaction(transaction);
      console.log('Registration transaction response:', response);

      // Wait for transaction to be processed
      if (response.hash) {
        await aptos.waitForTransaction({ transactionHash: response.hash });
        console.log('Registration transaction confirmed');
      }
      
      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
      
    } catch (error: unknown) {
      console.error('Registration error:', error);
      
      // Handle the case where user is already registered
      if (error instanceof Error && error.message && (
        error.message.includes('E_ALREADY_INITIALIZED') || 
        error.message.includes('ALREADY_INITIALIZED') ||
        error.message.includes('abort 0x2')
      )) {
        console.log('User already registered, redirecting to dashboard');
        setSuccess(true);
        setTimeout(() => {
          router.push('/dashboard');
        }, 1000);
        return;
      }
      
      setError(error instanceof Error ? error.message : 'Failed to register. Please try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  const checkExistingRegistration = async () => {
    if (!account) return;

    try {
      const profileData = await aptos.view({
        payload: {
          function: CONTRACT_FUNCTIONS.GET_USER_PROFILE as `${string}::${string}::${string}`,
          functionArguments: [account.accountAddress.toString()],
        }
      });

      if (profileData && profileData.length > 0) {
        console.log('User already has profile, redirecting to dashboard');
        router.push('/dashboard');
      }
    } catch (error) {
      console.log('No existing profile found');
    }
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl p-8 border border-cyan-100 shadow-cyan-500/10 text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
          <CheckCircle className="text-white" size={36} />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Registration Successful! 🎉</h2>
        <p className="text-gray-600 mb-8 text-lg">Redirecting to your dashboard...</p>
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl p-8 border border-cyan-100 shadow-cyan-500/10">
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
          <Sparkles className="text-white" size={36} />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Complete Registration</h2>
        <p className="text-gray-600 text-lg">Create your profile to start earning RCPT tokens for every receipt</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={18} />
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      <div className="space-y-4 mb-8">
        <button
          onClick={handleRegister}
          disabled={isRegistering}
          className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-all duration-300 shadow-xl shadow-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg"
        >
          {isRegistering ? (
            <>
              <Loader2 size={24} className="animate-spin" />
              Registering...
            </>
          ) : (
            <>
              <UserPlus size={24} />
              Register Now
            </>
          )}
        </button>

        <button
          onClick={checkExistingRegistration}
          className="w-full px-6 py-3 text-cyan-600 hover:text-cyan-700 transition-colors font-medium"
        >
          Check if Already Registered
        </button>

        <button
          onClick={() => router.push('/dashboard')}
          className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors font-medium"
        >
          Try Dashboard Anyway
        </button>
      </div>

      <div className="text-center">
        <p className="text-sm text-cyan-600 font-medium">
          🔐 Registration creates your profile on the Aptos blockchain
        </p>
      </div>
    </div>
  );
}