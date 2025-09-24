"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useWallet } from "@/lib/wallet-context";
import { useRouter } from 'next/navigation';
import { aptos, CONTRACT_FUNCTIONS, formatAmount, formatRCPT, UserProfile, Receipt as ReceiptType, SystemStats } from '@/lib/aptos';
import { Receipt, Coins, TrendingUp, Upload, Plus, Calendar, DollarSign, Trophy, LogOut, UserPlus, CreditCard, ShoppingBag, Award, Sparkles, CheckCircle, Activity, Zap, Target, BarChart3, Wallet, Database } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export default function DashboardPage() {
  const { connected, account, disconnect, signAndSubmitTransaction } = useWallet();
  const router = useRouter();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [receipts, setReceipts] = useState<ReceiptType[]>([]);
  const [rcptBalance, setRcptBalance] = useState<number>(0);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!connected || !account) {
      router.push('/');
      return;
    }

    loadDashboardData();
  }, [connected, account, router]);

  const registerWithReceiptCore = async () => {
    if (!connected || !account) {
      throw new Error('Wallet not connected');
    }

    console.log('📝 Registering with receipt core system...');
    
    const response = await signAndSubmitTransaction({
      type: "entry_function_payload",
      function: CONTRACT_FUNCTIONS.REGISTER_USER,
      arguments: [],
    });

    console.log('✅ Registered with receipt core:', response);
    return response;
  };

  const loadDashboardData = async () => {
    if (!account || !account.accountAddress) return;

    try {
      setLoading(true);

      // Try to load user profile
      try {
        const profileData = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_USER_PROFILE as `${string}::${string}::${string}`,
            functionArguments: [account.accountAddress.toString()],
          }
        });

        // Check if profile data exists and is valid
        if (profileData && profileData.length >= 5) {
          const profile: UserProfile = {
            total_receipts: profileData[0] as string,
            total_spent: profileData[1] as string,
            total_rewards_earned: profileData[2] as string,
            streak_count: profileData[3] as string,
            registration_timestamp: profileData[4] as string,
          };
          setUserProfile(profile);
        } else {
          // Set default profile for new users
          const defaultProfile: UserProfile = {
            total_receipts: "0",
            total_spent: "0", 
            total_rewards_earned: "0",
            streak_count: "0",
            registration_timestamp: Date.now().toString(),
          };
          setUserProfile(defaultProfile);
        }
      } catch (profileError) {
        console.log('User profile not found, attempting automatic registration...');
        
        // Try to automatically register the user
        try {
          const shouldRegister = confirm(
            'Welcome to Aptos Receipts! 🎉\n\n' +
            'You need to register with the receipt system to get started.\n' +
            'This will create your profile and enable you to:\n' +
            '• Upload and manage receipts\n' +
            '• Earn RCPT tokens\n' +
            '• Track spending analytics\n\n' +
            'Would you like to register now?'
          );
          
          if (shouldRegister) {
            await registerWithReceiptCore();
            alert('Registration successful! Welcome to Aptos Receipts! 🎉\n\nYou can now start uploading receipts and earning rewards.');
            // Reload the dashboard after registration
            setTimeout(() => {
              window.location.reload();
            }, 1000);
            return;
          }
        } catch (regError) {
          console.error('Registration failed:', regError);
          alert('Registration failed. Please try again or contact support.');
        }
        
        // Set default profile for unregistered users
        const defaultProfile: UserProfile = {
          total_receipts: "0",
          total_spent: "0",
          total_rewards_earned: "0", 
          streak_count: "0",
          registration_timestamp: Date.now().toString(),
        };
        setUserProfile(defaultProfile);
      }

      // Load user receipts (optional)
      try {
        const receiptsData = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_USER_RECEIPTS as `${string}::${string}::${string}`,
            functionArguments: [account.accountAddress.toString()],
          }
        });
        setReceipts(receiptsData as ReceiptType[]);
      } catch (receiptsError) {
        console.log('No receipts found, using empty array');
        setReceipts([]);
      }

      // Load RCPT balance (optional)
      try {
        const balance = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_BALANCE as `${string}::${string}::${string}`,
            functionArguments: [account.accountAddress.toString()],
          }
        });
        setRcptBalance(formatRCPT(balance[0] as string));
      } catch (error) {
        console.log('RCPT balance not available, using default');
        setRcptBalance(0);
      }

      // Load system stats (optional)
      try {
        const stats = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_SYSTEM_STATS as `${string}::${string}::${string}`,
            functionArguments: [],
          }
        });

        const systemData: SystemStats = {
          total_receipts: stats[0] as string,
          total_rewards_distributed: stats[1] as string,
          total_users: stats[2] as string,
        };

        setSystemStats(systemData);
      } catch (statsError) {
        console.log('System stats not available, using defaults');
        const defaultStats: SystemStats = {
          total_receipts: "0",
          total_rewards_distributed: "0",
          total_users: "0",
        };
        setSystemStats(defaultStats);
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Set default values instead of redirecting
      const defaultProfile: UserProfile = {
        total_receipts: "0",
        total_spent: "0",
        total_rewards_earned: "0",
        streak_count: "0",
        registration_timestamp: Date.now().toString(),
      };
      setUserProfile(defaultProfile);
      setReceipts([]);
      setRcptBalance(0);
    } finally {
      setLoading(false);
    }
  };

  const containerRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (containerRef.current && headerRef.current && cardsRef.current && !loading) {
      gsap.set([headerRef.current, cardsRef.current], { opacity: 0, y: 50 })
      
      const tl = gsap.timeline()
      tl.to(headerRef.current, { opacity: 1, y: 0, duration: 1.2, ease: "power3.out" })
      tl.to(cardsRef.current, { opacity: 1, y: 0, duration: 1, ease: "power3.out" }, "-=0.5")
      
      // Animate stats cards with stagger
      gsap.fromTo(".stats-card", 
        { opacity: 0, y: 30, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.1, ease: "back.out(1.7)" }
      )
    }
  }, [loading])

  if (!connected || !account) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-cyan-600 mx-auto mb-4"></div>
          <p className="text-xl text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <section ref={containerRef}>
      <div className="flex flex-col gap-0.5 p-0.5 h-screen">
        {/* Header Section */}
        <div ref={headerRef} className="relative flex-1/4 bg-cyan-500 text-white rounded-4xl flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <Receipt size={60} />
            <div>
              <span className="font-sans text-4xl">Aptos Receipts</span>
              <div className="text-sm opacity-80">
                {account.accountAddress.toString().slice(0, 8)}...{account.accountAddress.toString().slice(-8)}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{rcptBalance.toFixed(2)} RCPT</div>
            <div className="text-sm opacity-80">${userProfile ? formatAmount(userProfile.total_spent).toFixed(2) : '0.00'} Spent</div>
          </div>
          <div className="absolute top-0 right-0 p-5 border-b-2 border-l-2 border-white rounded-bl-md">
            <button onClick={disconnect} className="hover:scale-110 transition-transform">
              <LogOut size={32} />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex gap-0.5 flex-3/4">
          {/* Main Upload Section - Simplified */}
          <div className="flex-1 bg-cyan-500 text-white rounded-4xl p-8 flex flex-col">
            <div className="text-center mb-8">
              <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Upload size={48} />
              </div>
              <h2 className="font-sans text-5xl mb-4">Upload Receipt</h2>
              <p className="text-xl opacity-90">Earn RCPT tokens instantly</p>
            </div>
            
            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-white/20 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold">{userProfile?.total_receipts || '0'}</div>
                <div className="text-sm opacity-80">Receipts</div>
              </div>
              <div className="bg-white/20 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold">{userProfile ? formatRCPT(userProfile.total_rewards_earned).toFixed(0) : '0'}</div>
                <div className="text-sm opacity-80">RCPT Earned</div>
              </div>
              <div className="bg-white/20 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold">{userProfile?.streak_count || '0'}</div>
                <div className="text-sm opacity-80">Day Streak</div>
              </div>
            </div>

            {/* Call to Action */}
            <div className="mt-auto">
              <button
                onClick={() => router.push('/upload')}
                className="bg-white hover:bg-gray-100 text-cyan-600 active:scale-95 duration-300 rounded-2xl px-8 py-6 text-2xl font-bold w-full flex items-center justify-center gap-4 shadow-lg"
              >
                <Receipt size={32} />
                Upload Receipt Now
              </button>
              <p className="text-center text-sm opacity-80 mt-4">Drag & drop or click to upload</p>
            </div>
          </div>

          {/* Registration Notice for New Users */}
          {userProfile && userProfile.total_receipts === "0" && userProfile.total_spent === "0" && (
            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100/50 border border-cyan-200 rounded-2xl p-8 mb-8 shadow-lg shadow-cyan-500/5">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-500/25">
                  <Sparkles className="text-white" size={28} />
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">Welcome to Aptos Receipts! 🎉</h3>
                  <p className="text-gray-700 mb-6 text-lg leading-relaxed">
                    It looks like you&apos;re new here. Start your receipt earning journey and get rewarded with RCPT tokens for every receipt you upload.
                  </p>
                  <div className="flex gap-4">
                    <button
                      onClick={() => router.push('/register')}
                      className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-colors font-semibold shadow-lg shadow-cyan-500/25"
                    >
                      <UserPlus size={20} />
                      Complete Registration
                    </button>
                    <button
                      onClick={() => router.push('/upload')}
                      className="flex items-center gap-2 px-6 py-3 bg-white text-cyan-600 border border-cyan-300 rounded-xl hover:bg-cyan-50 transition-colors font-semibold"
                    >
                      <Upload size={20} />
                      Try Upload Receipt
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stats & Actions Panel */}
          <div className="w-96 bg-white text-gray-900 rounded-4xl p-8 flex flex-col">
            {/* Wallet Info */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Wallet size={32} className="text-cyan-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Your Wallet</h3>
              <div className="bg-cyan-50 rounded-xl p-4">
                <div className="text-3xl font-bold text-cyan-600">{rcptBalance.toFixed(2)} RCPT</div>
                <div className="text-sm text-gray-600">Current Balance</div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="mb-8">
              <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Activity size={20} className="text-cyan-600" />
                Recent Activity
              </h4>
              {receipts.length > 0 ? (
                <div className="space-y-3">
                  {receipts.slice(0, 3).map((receipt, index) => (
                    <div key={index} className="bg-gray-50 rounded-lg p-3 flex justify-between items-center">
                      <div>
                        <div className="font-medium text-sm">{receipt.merchant_name}</div>
                        <div className="text-xs text-gray-500">${formatAmount(receipt.amount).toFixed(2)}</div>
                      </div>
                      <div className="text-cyan-600 font-medium text-sm">
                        +{formatRCPT(receipt.reward_amount).toFixed(2)} RCPT
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-gray-50 rounded-lg p-6 text-center">
                  <Receipt size={32} className="text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">No receipts yet</p>
                  <p className="text-gray-400 text-xs">Upload your first receipt to get started</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-auto space-y-3">
              <button
                onClick={() => router.push('/upload')}
                className="w-full bg-cyan-500 hover:bg-cyan-600 text-white active:scale-95 duration-300 rounded-xl py-4 text-lg font-semibold flex items-center justify-center gap-3"
              >
                <Upload size={20} />
                Upload Receipt
              </button>
              <button
                onClick={() => router.push('/wrapped')}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white active:scale-95 duration-300 rounded-xl py-3 text-base font-semibold flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25"
              >
                <Sparkles size={18} />
                Your 2025 Wrapped
              </button>
              <button
                onClick={() => router.push('/marketplace')}
                className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white active:scale-95 duration-300 rounded-xl py-3 text-base font-semibold flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25"
              >
                <Database size={18} />
                Data Marketplace
              </button>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}