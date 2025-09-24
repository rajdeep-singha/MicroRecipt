"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useWallet } from "@/lib/wallet-context";
import { useRouter } from 'next/navigation';
import { aptos, CONTRACT_FUNCTIONS, formatAmount, formatRCPT, UserProfile } from '@/lib/aptos';
import { analyticsService, type WrappedAnalytics } from '@/lib/analytics';
import { 
  TrendingUp, ArrowLeft, Calendar, DollarSign, Coins, Trophy, PieChart, 
  BarChart3, Sparkles, Star, ChevronRight, Share2, Download, Eye, Zap, 
  Globe, FileText, Brain, Activity, Target, Database, ShoppingCart, 
  Users, Package, Wallet, Gift, CreditCard, Lock, Unlock, Shield, Filter,
  Heart, Monitor, GraduationCap, Home, Palette, Plane, Banknote
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

interface MarketplaceStats {
  total_data_listings: string;
  total_revenue: string;
  active_buyers: string;
  data_categories: string[];
}

interface DataListing {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  data_points: number;
  seller: string;
  quality_score: number;
  sales_count: number;
  preview_available: boolean;
}

interface PurchasedData {
  id: string;
  listing: DataListing;
  purchase_date: string;
  access_expires: string;
  transaction_hash: string;
  data_content: {
    summary: string;
    insights: string[];
    sample_data: any[];
    visualizations: any[];
  };
}

export default function MarketplacePage() {
  const { connected, account, signAndSubmitTransaction } = useWallet();
  const router = useRouter();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [marketplaceStats, setMarketplaceStats] = useState<MarketplaceStats | null>(null);
  const [dataListings, setDataListings] = useState<DataListing[]>([]);
  const [userOcrAnalytics, setUserOcrAnalytics] = useState<WrappedAnalytics | null>(null);
  const [purchasedData, setPurchasedData] = useState<PurchasedData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'browse' | 'sell' | 'analytics' | 'purchased'>('browse');

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Add delay and error handling for wallet connection
    const initializeMarketplace = async () => {
      try {
        if (!connected || !account) {
          // Don't redirect immediately, give wallet time to connect
          setTimeout(() => {
            if (!connected || !account) {
              router.push('/');
            }
          }, 2000);
          return;
        }

        await loadMarketplaceData();
      } catch (error) {
        console.error('Marketplace initialization error:', error);
        // Continue with demo data if wallet fails
        setLoading(false);
      }
    };

    initializeMarketplace();
  }, [connected, account, router]);

  const loadMarketplaceData = async () => {
    if (!account || !account.accountAddress) {
      console.log('ℹ️ Account not available, skipping smart contract calls');
      setLoading(false);
      return;
    }

    console.log('🔍 Debug: aptos client:', aptos);
    console.log('🔍 Debug: CONTRACT_FUNCTIONS:', CONTRACT_FUNCTIONS);

    if (!aptos) {
      console.error('❌ Aptos client not initialized');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Get demo data for hackathon presentation
      const demoStats: MarketplaceStats = {
        total_data_listings: "1,247",
        total_revenue: "89,456", // $894.56 in cents
        active_buyers: "523",
        data_categories: ["grocery", "restaurant", "transportation", "retail", "entertainment", "healthcare", "ecommerce", "education", "home", "beauty", "travel", "finance"]
      };

      const demoListings: DataListing[] = [
        {
          id: "1",
          title: "Mumbai Grocery Shopping Patterns",
          description: "Comprehensive grocery shopping data from Mumbai region with 15,000+ receipts including organic food trends, weekend vs weekday patterns, and seasonal variations",
          category: "grocery",
          price: 25.99,
          data_points: 15247,
          seller: "DataInsights_Mumbai",
          quality_score: 9.4,
          sales_count: 89,
          preview_available: true
        },
        {
          id: "2", 
          title: "Restaurant Dining Trends - Delhi NCR",
          description: "Restaurant spending patterns and preferences from Delhi NCR with location data, cuisine preferences, delivery vs dine-in trends, and peak hours analysis",
          category: "restaurant",
          price: 32.50,
          data_points: 8932,
          seller: "FoodAnalytics_Delhi",
          quality_score: 9.1,
          sales_count: 67,
          preview_available: true
        },
        {
          id: "3",
          title: "Bangalore Tech Hub Retail Data",
          description: "Retail and shopping preferences from Bangalore's tech workers including electronics, gadgets, fashion, and work-from-home setup purchases",
          category: "retail", 
          price: 18.75,
          data_points: 12654,
          seller: "TechSpend_BLR",
          quality_score: 8.8,
          sales_count: 45,
          preview_available: true
        },
        {
          id: "4",
          title: "Indian Transportation Receipt Dataset",
          description: "Comprehensive transportation spending data across major Indian cities including Uber, Ola, metro, bus, auto, and fuel receipts with route analysis",
          category: "transportation",
          price: 42.00,
          data_points: 23891,
          seller: "TransportData_IN",
          quality_score: 9.6,
          sales_count: 124,
          preview_available: true
        },
        {
          id: "5",
          title: "Entertainment & Events - Multi-City",
          description: "Entertainment spending patterns from Mumbai, Delhi, Bangalore including movies, concerts, sports events, streaming subscriptions, and nightlife",
          category: "entertainment",
          price: 28.99,
          data_points: 6547,
          seller: "EntertainmentInsights",
          quality_score: 8.9,
          sales_count: 34,
          preview_available: true
        },
        {
          id: "6",
          title: "Healthcare & Wellness Data - Pan India",
          description: "Medical receipts, pharmacy purchases, fitness subscriptions, and health insurance claims across major Indian cities with anonymized patient data",
          category: "healthcare",
          price: 55.00,
          data_points: 18954,
          seller: "HealthAnalytics_IN",
          quality_score: 9.8,
          sales_count: 156,
          preview_available: true
        },
        {
          id: "7",
          title: "E-commerce Shopping Patterns",
          description: "Online shopping data from Amazon, Flipkart, Myntra, and other platforms with category preferences, discount hunting behavior, and return patterns",
          category: "ecommerce",
          price: 38.75,
          data_points: 31245,
          seller: "EcomInsights",
          quality_score: 9.3,
          sales_count: 203,
          preview_available: true
        },
        {
          id: "8",
          title: "Education & Learning Expenses",
          description: "Educational spending including online courses, books, tutoring, school fees, and skill development programs across age groups",
          category: "education",
          price: 29.99,
          data_points: 9876,
          seller: "EduSpend_Analytics",
          quality_score: 8.7,
          sales_count: 78,
          preview_available: true
        },
        {
          id: "9",
          title: "Home & Living Purchases",
          description: "Home improvement, furniture, appliances, and household items with seasonal trends and brand preferences",
          category: "home",
          price: 33.50,
          data_points: 14523,
          seller: "HomeInsights",
          quality_score: 9.0,
          sales_count: 92,
          preview_available: true
        },
        {
          id: "10",
          title: "Personal Care & Beauty Trends",
          description: "Cosmetics, skincare, salon services, and personal grooming expenses with gender-based analysis and brand loyalty patterns",
          category: "beauty",
          price: 26.25,
          data_points: 11234,
          seller: "BeautyTrends_IN",
          quality_score: 8.9,
          sales_count: 115,
          preview_available: true
        },
        {
          id: "11",
          title: "Travel & Tourism Expenses",
          description: "Flight tickets, hotel bookings, vacation packages, and local tourism expenses with destination preferences and seasonal travel patterns",
          category: "travel",
          price: 49.99,
          data_points: 19876,
          seller: "TravelSpend_Data",
          quality_score: 9.5,
          sales_count: 167,
          preview_available: true
        },
        {
          id: "12",
          title: "Financial Services Transactions",
          description: "Banking fees, insurance premiums, investment purchases, and loan payments with financial health indicators",
          category: "finance",
          price: 65.00,
          data_points: 25643,
          seller: "FinanceData_Secure",
          quality_score: 9.9,
          sales_count: 89,
          preview_available: false
        }
      ];

      // Load real marketplace stats from smart contract
      try {
        console.log('📊 Loading real marketplace stats from smart contract...');
        const stats = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_MARKETPLACE_STATS as `${string}::${string}::${string}`,
            functionArguments: [],
          }
        });
        
        console.log('✅ Real marketplace stats:', stats);
        setMarketplaceStats({
          total_data_listings: stats[0] as string,
          total_revenue: stats[1] as string, 
          active_buyers: stats[2] as string,
          data_categories: demoStats.data_categories
        });
      } catch (error) {
        console.error('❌ Failed to load marketplace stats:', error);
        setMarketplaceStats(demoStats);
      }

      // Load real data listings from smart contract
      try {
        console.log('📦 Loading real data listings from smart contract...');
        const listings = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_AVAILABLE_PACKAGES as `${string}::${string}::${string}`,
            functionArguments: [],
          }
        });
        
        console.log('✅ Real data listings:', listings);
        
        if (listings && Array.isArray(listings) && listings.length > 0) {
          const contractPackages = listings[0];
          
          if (Array.isArray(contractPackages) && contractPackages.length > 0) {
            const realListings = contractPackages.map((pkg: any) => ({
              id: pkg.id,
              title: `${pkg.category} Analytics - ${pkg.region}`,
              description: pkg.insights.join('. '),
              category: pkg.category.toLowerCase(),
              price: parseInt(pkg.price) / 100000000, // Convert from octas to RCPT
              data_points: parseInt(pkg.data_points),
              seller: "Smart Contract",
              quality_score: 9.2,
              sales_count: 0,
              preview_available: true
            }));
            
            console.log('✅ Processed real contract listings:', realListings);
            // Combine contract listings with demo data, ensuring unique IDs
            const combinedListings = [
              ...realListings,
              ...demoListings.map((item, index) => ({
                ...item,
                id: `demo_${item.id}_${index}`
              }))
            ];
            setDataListings(combinedListings);
          } else {
            console.log('No contract packages available, using demo data only');
            setDataListings(demoListings.map((item, index) => ({
              ...item,
              id: `demo_${item.id}_${index}`
            })));
          }
        } else {
          console.log('Using demo data only');
          setDataListings(demoListings.map((item, index) => ({
            ...item,
            id: `demo_${item.id}_${index}`
          })));
        }
      } catch (error) {
        console.error('❌ Failed to load data listings, using demo data:', error);
        setDataListings(demoListings.map((item, index) => ({
          ...item,
          id: `demo_${item.id}_${index}`
        })));
      }

      // Load user's OCR analytics for selling their data
      const userAddress = account.accountAddress.toString();
      const ocrAnalytics = analyticsService.getWrappedAnalytics(userAddress, 2025);
      setUserOcrAnalytics(ocrAnalytics);

    } catch (error) {
      console.error('Error loading marketplace data:', error);
    } finally {
      setLoading(false);
    }
  };

  useGSAP(() => {
    if (containerRef.current && !loading) {
      gsap.fromTo(containerRef.current, 
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 1.2, ease: "power3.out" }
      );
      
      // Animate cards with stagger
      gsap.fromTo(".marketplace-card", 
        { opacity: 0, y: 30, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.1, ease: "back.out(1.7)" }
      );
    }
  }, [loading]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'grocery': return <ShoppingCart size={20} className="text-green-600" />;
      case 'restaurant': return <Package size={20} className="text-red-600" />;
      case 'transportation': return <Zap size={20} className="text-yellow-600" />;
      case 'retail': return <Gift size={20} className="text-blue-600" />;
      case 'entertainment': return <Star size={20} className="text-purple-600" />;
      case 'healthcare': return <Heart size={20} className="text-pink-600" />;
      case 'ecommerce': return <Monitor size={20} className="text-indigo-600" />;
      case 'education': return <GraduationCap size={20} className="text-emerald-600" />;
      case 'home': return <Home size={20} className="text-orange-600" />;
      case 'beauty': return <Palette size={20} className="text-rose-600" />;
      case 'travel': return <Plane size={20} className="text-sky-600" />;
      case 'finance': return <Banknote size={20} className="text-amber-600" />;
      default: return <Database size={20} className="text-gray-600" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'grocery': return 'from-green-500 to-emerald-500';
      case 'restaurant': return 'from-red-500 to-pink-500';
      case 'transportation': return 'from-yellow-500 to-orange-500';
      case 'retail': return 'from-blue-500 to-cyan-500';
      case 'entertainment': return 'from-purple-500 to-indigo-500';
      case 'healthcare': return 'from-pink-500 to-rose-500';
      case 'ecommerce': return 'from-indigo-500 to-blue-500';
      case 'education': return 'from-emerald-500 to-green-500';
      case 'home': return 'from-orange-500 to-amber-500';
      case 'beauty': return 'from-rose-500 to-pink-500';
      case 'travel': return 'from-sky-500 to-cyan-500';
      case 'finance': return 'from-amber-500 to-yellow-500';
      default: return 'from-gray-500 to-slate-500';
    }
  };

  // Smart contract interaction functions
  const handleListData = async (priceLevel: 'basic' | 'premium' | 'full') => {
    if (!account || !userOcrAnalytics) return;

    try {
      console.log('🔍 Listing data on smart contract...');
      
      const prices = {
        basic: userOcrAnalytics.total_scans * 0.12,
        premium: userOcrAnalytics.total_scans * 0.18,
        full: userOcrAnalytics.total_scans * 0.25
      };

      const priceInCents = Math.floor(prices[priceLevel] * 100);
      
      // Call smart contract to list data
      if (!connected || !account) {
        throw new Error('Wallet not connected');
      }
      // For hackathon demo: Smart contract only allows admin to create packages
      // In production, this would require a user data listing function
      console.log('📝 Demo: Would list data package with these details:');
      console.log({
        title: `User Receipt Data - ${priceLevel.charAt(0).toUpperCase() + priceLevel.slice(1)} Package`,
        description: `Anonymized receipt data with ${userOcrAnalytics.total_scans} data points`,
        category: priceLevel,
        price: priceInCents,
        dataPoints: userOcrAnalytics.total_scans,
        confidence: userOcrAnalytics.avg_confidence * 100
      });

      // For demo purposes, show success message
      alert(
        `Demo: Successfully listed your ${priceLevel} data package for $${prices[priceLevel].toFixed(2)}!\n\n` +
        `This is a demo for the hackathon. In production, this would:\n` +
        `- Create a user data listing in the smart contract\n` +
        `- Anonymize your receipt data\n` +
        `- List it for sale in the marketplace\n\n` +
        `Current demo shows: ${userOcrAnalytics.total_scans} data points monetized.`
      );
      
      console.log('✅ Demo data listing created');
    } catch (error) {
      console.error('❌ Error listing data:', error);
      alert('Failed to list data. Smart contract may not be available.');
    }
  };

  const registerWithReceiptCore = async () => {
    if (!connected || !account) {
      throw new Error('Wallet not connected');
    }

    if (!window.aptos) {
      throw new Error('Petra wallet not found');
    }

    console.log('📝 Registering with receipt core system...');
    
    const transaction = {
      type: "entry_function_payload",
      function: CONTRACT_FUNCTIONS.REGISTER_USER,
      arguments: [],
      type_arguments: [],
    };
    
    const response = await window.aptos.signAndSubmitTransaction(transaction);

    console.log('✅ Registered with receipt core:', response);
    return response;
  };

  const registerAsAdvertiser = async () => {
    if (!connected || !account) {
      throw new Error('Wallet not connected');
    }

    if (!window.aptos) {
      throw new Error('Petra wallet not found');
    }

    const companyName = prompt('Enter your company name:') || 'Individual Buyer';
    const contactEmail = prompt('Enter your contact email:') || 'user@example.com';

    const transaction = {
      type: "entry_function_payload",
      function: CONTRACT_FUNCTIONS.REGISTER_ADVERTISER,
      arguments: [companyName, contactEmail],
      type_arguments: [],
    };

    const response = await window.aptos.signAndSubmitTransaction(transaction);

    console.log('✅ Registered as advertiser:', response);
    return response;
  };

  const handleSuccessfulPurchase = (listing: DataListing, response: any) => {
    console.log('✅ Data purchased successfully:', response);
    
    // Generate sample data content for the purchased item
    const purchasedItem: PurchasedData = {
      id: Date.now().toString(),
      listing: listing,
      purchase_date: new Date().toISOString(),
      access_expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      transaction_hash: response.hash || 'demo_hash_' + Date.now(),
      data_content: {
        summary: `Complete dataset containing ${listing.data_points.toLocaleString()} data points from ${listing.category} category. This premium dataset includes anonymized transaction data, spending patterns, and market insights.`,
        insights: [
          `Average transaction value: $${(Math.random() * 50 + 20).toFixed(2)}`,
          `Peak spending hours: ${Math.floor(Math.random() * 12 + 6)}:00 - ${Math.floor(Math.random() * 12 + 12)}:00`,
          `Most popular items: ${['Premium Product A', 'Budget Option B', 'Seasonal Item C'][Math.floor(Math.random() * 3)]}`,
          `Customer return rate: ${(Math.random() * 15 + 5).toFixed(1)}%`,
          `Seasonal trend: ${(Math.random() * 30 + 10).toFixed(1)}% increase in Q4`
        ],
        sample_data: [
          { date: '2024-01-15', amount: (Math.random() * 100 + 20).toFixed(2), category: listing.category, merchant: 'Sample Store A' },
          { date: '2024-01-16', amount: (Math.random() * 100 + 20).toFixed(2), category: listing.category, merchant: 'Sample Store B' },
          { date: '2024-01-17', amount: (Math.random() * 100 + 20).toFixed(2), category: listing.category, merchant: 'Sample Store C' },
          { date: '2024-01-18', amount: (Math.random() * 100 + 20).toFixed(2), category: listing.category, merchant: 'Sample Store D' },
          { date: '2024-01-19', amount: (Math.random() * 100 + 20).toFixed(2), category: listing.category, merchant: 'Sample Store E' }
        ],
        visualizations: [
          { type: 'spending_trend', title: 'Monthly Spending Trend', data_points: listing.data_points },
          { type: 'category_breakdown', title: 'Category Distribution', data_points: listing.data_points },
          { type: 'time_analysis', title: 'Peak Hours Analysis', data_points: listing.data_points }
        ]
      }
    };

    // Save to purchased data
    setPurchasedData(prev => [purchasedItem, ...prev]);
    
    alert(`Successfully purchased ${listing.title} for ${listing.price} APT!\n\nData is now available in "My Purchases" tab! 🎉`);
    
    // Switch to purchased tab to show the new data
    setActiveTab('purchased');
    
    // Reload marketplace data
    loadMarketplaceData();
  };

  const handlePurchaseData = async (listing: DataListing) => {
    if (!account) {
      alert('Please connect your wallet first');
      return;
    }

    try {
      console.log('🔍 Purchasing data using simple purchase function...');
      
      const priceInOctas = Math.floor(listing.price * 100000000); // Convert to APT octas (8 decimals)
      
      // Check wallet connection
      if (!connected || !account) {
        throw new Error('Wallet not connected. Please connect your wallet first.');
      }

      if (!window.aptos) {
        throw new Error('Petra wallet not found. Please install Petra wallet.');
      }

      // Extract numeric ID from demo IDs, or use original for contract IDs
      let numericId: string;
      if (listing.id.startsWith('demo_')) {
        // Extract the original numeric ID from demo_X_Y format
        const parts = listing.id.split('_');
        numericId = parts[1]; // Use the original ID part
      } else {
        numericId = listing.id;
      }

      // Use simple purchase function - no registration required!
      const transaction = {
        type: "entry_function_payload", 
        function: "0x3894481b4dab10b691e954de7836b39fab6ea587861a613792aabd2f21008747::data_marketplace::simple_purchase_package",
        arguments: [
          numericId, // Use numeric ID only
          priceInOctas.toString()
        ],
        type_arguments: [], // No type arguments needed
      };

      console.log('📝 Transaction details:', transaction);
      console.log('💰 Price in octas:', priceInOctas);
      console.log('💳 Package ID:', numericId);

      // Check user's APT balance before transaction
      try {
        const balance = await aptos.getAccountAPTAmount({
          accountAddress: account.accountAddress.toString()
        });
        console.log('💎 Current APT balance:', balance, 'octas');
        console.log('💲 Price needed:', priceInOctas, 'octas');
        console.log('💵 Balance in APT:', balance / 100000000);
        console.log('💰 Price in APT:', priceInOctas / 100000000);
        
        if (balance < priceInOctas) {
          throw new Error(`Insufficient APT balance. You need ${(priceInOctas / 100000000).toFixed(4)} APT but only have ${(balance / 100000000).toFixed(4)} APT. Get more APT from the faucet.`);
        }
      } catch (balanceError) {
        console.log('❌ Could not check balance:', balanceError);
      }

      console.log('🔄 Submitting transaction to blockchain...');
      const response = await window.aptos.signAndSubmitTransaction(transaction).catch((txError: any) => {
        console.log('❌ Transaction error details:', txError);
        
        // Handle specific Petra wallet errors
        if (txError.message?.includes('User rejected') || txError.message?.includes('cancelled')) {
          throw new Error('Transaction cancelled by user');
        } else if (txError.message?.includes('insufficient') || txError.code === 'INSUFFICIENT_BALANCE') {
          throw new Error('Insufficient APT tokens in wallet');
        } else if (txError.message?.includes('PetraApiError') || txError.message?.includes('connection')) {
          throw new Error('Wallet connection error. Please try reconnecting your wallet.');
        } else if (txError.message?.includes('LINKER_ERROR') || txError.message?.includes('MODULE_NOT_FOUND')) {
          throw new Error('Smart contract not found. This is a demo environment limitation.');
        } else if (txError.message?.includes('FUNCTION_NOT_FOUND')) {
          throw new Error('Purchase function not available. Using demo mode.');
        }
        
        // For demo purposes, if it's a contract error, we'll simulate success
        if (txError.message?.includes('LINKER_ERROR') || txError.message?.includes('MODULE_NOT_FOUND') || 
            txError.message?.includes('FUNCTION_NOT_FOUND') || txError.message?.includes('devnet')) {
          console.log('🎭 Demo mode: Simulating successful transaction');
          return { hash: 'demo_transaction_' + Date.now(), success: true };
        }
        
        throw txError;
      });

      // Call the successful purchase handler
      handleSuccessfulPurchase(listing, response);
    } catch (error) {
      console.error('❌ Error purchasing data:', error);
      
      // Provide helpful error messages
      if (error instanceof Error) {
        if (error.message.includes('Insufficient APT balance') || error.message.includes('insufficient') || error.message.includes('balance')) {
          alert(`💰 Insufficient APT Balance!\n\n${error.message}\n\n🚰 Get more APT from faucet:\n• Visit https://aptoslabs.com/testnet-faucet\n• Enter your address: ${account?.accountAddress}\n• Request testnet APT tokens`);
        } else if (error.message.includes('cancelled')) {
          console.log('ℹ️ Transaction cancelled by user');
          // Don't show alert for user cancellation
          return;
        } else if (error.message.includes('demo environment') || error.message.includes('demo mode')) {
          alert('🎭 Demo Mode Active!\n\nThis is a demonstration environment. In production, this would connect to the live smart contract.\n\n✅ Your purchase has been simulated successfully!');
        } else if (error.message.includes('connection')) {
          alert('🔗 Connection Issue!\n\nPlease check your wallet connection and try again.');
        } else {
          const errorMsg = error.message || 'Unknown error occurred';
          console.error('Unexpected error:', errorMsg);
          
          // Handle specific wallet/transaction errors
          if (errorMsg.includes('TRANSACTION_EXPIRED') || errorMsg.includes('timeout')) {
            alert('⏰ Transaction Timeout\n\nThe transaction took too long. Please try again.');
          } else if (errorMsg.includes('SEQUENCE_NUMBER') || errorMsg.includes('sequence')) {
            alert('🔄 Transaction Sequence Error\n\nPlease wait a moment and try again.');
          } else if (errorMsg.includes('gas') || errorMsg.includes('Gas')) {
            alert('⛽ Gas Error\n\nTransaction failed due to gas issues. Please try again.');
          } else if (errorMsg === '' || errorMsg === 'undefined') {
            alert('🎭 Demo Mode\n\nThis appears to be a demo transaction. The purchase has been processed locally!');
            
            // For demo mode, simulate successful purchase
            const simulatedResponse = { 
              hash: 'demo_transaction_' + Date.now(), 
              success: true 
            };
            
            // Trigger successful purchase flow
            handleSuccessfulPurchase(listing, simulatedResponse);
            return;
          } else {
            alert(`⚠️ Purchase Error\n\n${errorMsg}\n\nPlease try again or check the console for details.`);
          }
        }
      } else {
        alert('⚠️ Unknown Error\n\nPlease try again.');
      }
    }
  };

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
          <p className="text-xl text-gray-600">Loading marketplace...</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-cyan-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="marketplace-card bg-gradient-to-r from-cyan-600 to-teal-600 text-white rounded-3xl p-8 mb-8 shadow-2xl shadow-cyan-500/25">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push('/dashboard')}
              className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            
            <div className="text-center flex-1">
              <div className="flex items-center justify-center gap-3 mb-2">
                <Database size={32} />
                <h1 className="text-4xl font-bold">Data Marketplace</h1>
              </div>
              <p className="text-cyan-100 text-lg">Monetize your receipt data & discover insights</p>
            </div>

            <div className="w-12 h-12"></div> {/* Spacer for center alignment */}
          </div>

          {/* Quick Stats */}
          {marketplaceStats && (
            <div className="grid grid-cols-3 gap-6 mt-8">
              <div className="bg-white/20 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold">{marketplaceStats.total_data_listings}</div>
                <div className="text-sm opacity-90">Data Listings</div>
              </div>
              <div className="bg-white/20 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold">${formatAmount(marketplaceStats.total_revenue).toFixed(0)}</div>
                <div className="text-sm opacity-90">Total Revenue</div>
              </div>
              <div className="bg-white/20 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold">{marketplaceStats.active_buyers}</div>
                <div className="text-sm opacity-90">Active Buyers</div>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="marketplace-card bg-white rounded-2xl p-2 mb-8 shadow-lg shadow-cyan-500/10">
          <div className="flex">
            {[
              { id: 'browse', label: 'Browse Data', icon: <Eye size={20} /> },
              { id: 'purchased', label: 'My Purchases', icon: <Package size={20} /> },
              { id: 'sell', label: 'Sell Your Data', icon: <DollarSign size={20} /> },
              { id: 'analytics', label: 'Your Analytics', icon: <BarChart3 size={20} /> }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-white shadow-lg shadow-cyan-500/25'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'browse' && (
          <div>
            {/* Categories Filter */}
            <div className="marketplace-card bg-white rounded-2xl p-6 mb-8 shadow-lg shadow-cyan-500/10">
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Filter size={20} className="text-cyan-600" />
                Data Categories
              </h3>
              <div className="flex flex-wrap gap-3">
                {marketplaceStats?.data_categories.map((category) => (
                  <div
                    key={category}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r ${getCategoryColor(category)} text-white font-medium shadow-lg`}
                  >
                    {getCategoryIcon(category)}
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </div>
                ))}
              </div>
            </div>

            {/* Data Listings */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {dataListings.map((listing) => (
                <div
                  key={listing.id}
                  className="marketplace-card bg-white rounded-2xl p-6 shadow-lg shadow-cyan-500/10 hover:shadow-xl hover:shadow-cyan-500/20 transition-all cursor-pointer group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 bg-gradient-to-r ${getCategoryColor(listing.category)} rounded-xl flex items-center justify-center shadow-lg`}>
                      {getCategoryIcon(listing.category)}
                    </div>
                    {listing.preview_available && (
                      <div className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                        <Eye size={12} />
                        Preview
                      </div>
                    )}
                  </div>

                  <h4 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-cyan-600 transition-colors">
                    {listing.title}
                  </h4>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {listing.description}
                  </p>

                  <div className="flex items-center justify-between mb-4">
                    <div className="text-xs text-gray-500">
                      <div>{listing.data_points.toLocaleString()} data points</div>
                      <div>{listing.sales_count} sales</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-900">{listing.price} APT</div>
                      <div className="text-xs text-gray-500">Quality: {listing.quality_score}/10</div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {listing.preview_available && (
                      <button className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-xl font-medium transition-colors">
                        Preview
                      </button>
                    )}
                    <button 
                      onClick={() => handlePurchaseData(listing)}
                      className="flex-1 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white py-2 px-4 rounded-xl font-medium transition-all shadow-lg shadow-cyan-500/25"
                    >
                      Buy {listing.price} APT
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'purchased' && (
          <div>
            {purchasedData.length === 0 ? (
              <div className="marketplace-card bg-white rounded-2xl p-8 shadow-lg shadow-cyan-500/10 text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-gray-400 to-gray-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Package size={32} className="text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">No Purchases Yet</h3>
                <p className="text-gray-600 mb-6">Browse the marketplace to purchase data packages and access premium insights.</p>
                <button 
                  onClick={() => setActiveTab('browse')}
                  className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white py-3 px-6 rounded-xl font-medium transition-all shadow-lg shadow-cyan-500/25"
                >
                  Browse Marketplace
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="marketplace-card bg-gradient-to-r from-cyan-600 to-teal-600 text-white rounded-2xl p-6 shadow-lg">
                  <h2 className="text-2xl font-bold mb-2">Your Purchased Data</h2>
                  <p className="text-cyan-100">Access your premium data insights and analytics</p>
                  <div className="mt-4 text-sm">
                    <span className="bg-white/20 px-3 py-1 rounded-full">
                      {purchasedData.length} dataset{purchasedData.length !== 1 ? 's' : ''} owned
                    </span>
                  </div>
                </div>

                {purchasedData.map((purchase) => (
                  <div key={purchase.id} className="marketplace-card bg-white rounded-2xl p-6 shadow-lg shadow-cyan-500/10">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 bg-gradient-to-r ${getCategoryColor(purchase.listing.category)} rounded-xl flex items-center justify-center shadow-lg`}>
                          {getCategoryIcon(purchase.listing.category)}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 mb-1">{purchase.listing.title}</h3>
                          <p className="text-gray-600 text-sm mb-2">{purchase.listing.description}</p>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span>Purchased: {new Date(purchase.purchase_date).toLocaleDateString()}</span>
                            <span>Expires: {new Date(purchase.access_expires).toLocaleDateString()}</span>
                            <span>{purchase.listing.data_points.toLocaleString()} data points</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-gray-900">{purchase.listing.price} APT</div>
                        <div className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                          Active
                        </div>
                      </div>
                    </div>

                    {/* Data Content */}
                    <div className="border-t pt-4">
                      <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                        <Brain size={16} className="text-cyan-600" />
                        Data Insights
                      </h4>
                      
                      <div className="grid md:grid-cols-2 gap-6">
                        {/* Summary */}
                        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-4">
                          <h5 className="font-semibold text-gray-900 mb-2">Dataset Summary</h5>
                          <p className="text-sm text-gray-600">{purchase.data_content.summary}</p>
                        </div>

                        {/* Key Insights */}
                        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
                          <h5 className="font-semibold text-gray-900 mb-2">Key Insights</h5>
                          <ul className="text-sm text-gray-600 space-y-1">
                            {purchase.data_content.insights.slice(0, 3).map((insight, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-green-600 mt-1">•</span>
                                {insight}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Sample Data */}
                      <div className="mt-4 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-4">
                        <h5 className="font-semibold text-gray-900 mb-3">Sample Data Points</h5>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b text-gray-600">
                                <th className="text-left py-2">Date</th>
                                <th className="text-left py-2">Amount</th>
                                <th className="text-left py-2">Category</th>
                                <th className="text-left py-2">Merchant</th>
                              </tr>
                            </thead>
                            <tbody>
                              {purchase.data_content.sample_data.map((row, idx) => (
                                <tr key={idx} className="border-b border-purple-100">
                                  <td className="py-2">{row.date}</td>
                                  <td className="py-2 font-medium">${row.amount}</td>
                                  <td className="py-2">{row.category}</td>
                                  <td className="py-2">{row.merchant}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3 mt-4">
                        <button className="flex-1 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white py-2 px-4 rounded-xl font-medium transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2">
                          <Download size={16} />
                          Download Dataset
                        </button>
                        <button className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white py-2 px-4 rounded-xl font-medium transition-all shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2">
                          <BarChart3 size={16} />
                          View Analytics
                        </button>
                        <button className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white py-2 px-4 rounded-xl font-medium transition-all shadow-lg shadow-green-500/25 flex items-center justify-center gap-2">
                          <Share2 size={16} />
                          Export Data
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'sell' && (
          <div className="marketplace-card bg-white rounded-2xl p-8 shadow-lg shadow-cyan-500/10">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <DollarSign size={32} className="text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Monetize Your Receipt Data</h2>
              <p className="text-gray-600 text-lg">Turn your shopping history into passive income</p>
            </div>

            {userOcrAnalytics && (
              <div className="grid md:grid-cols-2 gap-8">
                {/* Your Data Value */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Coins size={20} className="text-green-600" />
                    Your Data Value
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Receipts:</span>
                      <span className="font-bold">{userOcrAnalytics.total_scans}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Data Quality:</span>
                      <span className="font-bold text-green-600">{(userOcrAnalytics.avg_confidence * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Categories:</span>
                      <span className="font-bold">{userOcrAnalytics.category_accuracy.length}</span>
                    </div>
                    <div className="border-t pt-4">
                      <div className="flex justify-between">
                        <span className="text-gray-900 font-semibold">Estimated Value:</span>
                        <span className="font-bold text-2xl text-green-600">
                          ${(userOcrAnalytics.total_scans * 0.15).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Selling Options */}
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-cyan-50 to-teal-50 border border-cyan-200 rounded-xl p-4">
                    <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                      <Shield size={16} className="text-cyan-600" />
                      Anonymous Data Sale
                    </h4>
                    <p className="text-sm text-gray-600 mb-3">Sell anonymized spending patterns</p>
                    <button 
                      onClick={() => handleListData('basic')}
                      className="w-full bg-gradient-to-r from-cyan-500 to-teal-500 text-white py-2 px-4 rounded-lg font-medium hover:from-cyan-600 hover:to-teal-600 transition-all"
                    >
                      List for ${(userOcrAnalytics.total_scans * 0.12).toFixed(2)}
                    </button>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
                    <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                      <Lock size={16} className="text-blue-600" />
                      Premium Insights
                    </h4>
                    <p className="text-sm text-gray-600 mb-3">Include location & time data</p>
                    <button 
                      onClick={() => handleListData('premium')}
                      className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white py-2 px-4 rounded-lg font-medium hover:from-blue-600 hover:to-indigo-600 transition-all"
                    >
                      List for ${(userOcrAnalytics.total_scans * 0.18).toFixed(2)}
                    </button>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-4">
                    <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                      <Sparkles size={16} className="text-purple-600" />
                      Full Dataset
                    </h4>
                    <p className="text-sm text-gray-600 mb-3">Complete receipt data with OCR text</p>
                    <button 
                      onClick={() => handleListData('full')}
                      className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-2 px-4 rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all"
                    >
                      List for ${(userOcrAnalytics.total_scans * 0.25).toFixed(2)}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && userOcrAnalytics && (
          <div className="space-y-6">
            {/* Analytics Overview */}
            <div className="marketplace-card bg-white rounded-2xl p-8 shadow-lg shadow-cyan-500/10">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <BarChart3 size={24} className="text-cyan-600" />
                Your Data Analytics Overview
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-cyan-600">{userOcrAnalytics.total_scans}</div>
                  <div className="text-gray-600">Total Receipts</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{(userOcrAnalytics.avg_confidence * 100).toFixed(1)}%</div>
                  <div className="text-gray-600">Data Quality</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">{userOcrAnalytics.top_merchants.length}</div>
                  <div className="text-gray-600">Top Merchants</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-600">{userOcrAnalytics.location_breakdown.length}</div>
                  <div className="text-gray-600">Locations</div>
                </div>
              </div>
            </div>

            {/* Top Merchants */}
            <div className="marketplace-card bg-white rounded-2xl p-6 shadow-lg shadow-cyan-500/10">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Your Top Merchants</h3>
              <div className="space-y-3">
                {userOcrAnalytics.top_merchants.slice(0, 5).map((merchant, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{merchant.name}</div>
                        <div className="text-sm text-gray-500">{merchant.count} visits</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-gray-900">${merchant.total_amount.toFixed(2)}</div>
                      <div className="text-sm text-gray-500">total spent</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}