"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useWallet } from "@/lib/wallet-context";
import { useRouter } from 'next/navigation';
import { aptos, CONTRACT_FUNCTIONS, formatAmount, formatRCPT, UserProfile, Receipt as ReceiptType, CategoryStats } from '@/lib/aptos';
import { analyticsService, type WrappedAnalytics } from '@/lib/analytics';
import { Receipt, TrendingUp, ArrowLeft, Calendar, DollarSign, Coins, Trophy, PieChart, BarChart3, Sparkles, Star, ChevronRight, Share2, Download, Eye, Zap, Globe, FileText, Brain, Activity, Target } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

export default function WrappedPage() {
  const { connected, account } = useWallet();
  const router = useRouter();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [receipts, setReceipts] = useState<ReceiptType[]>([]);
  const [categoryStats, setCategoryStats] = useState<CategoryStats | null>(null);
  const [ocrAnalytics, setOcrAnalytics] = useState<WrappedAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentYear] = useState(new Date().getFullYear());
  const [currentStory, setCurrentStory] = useState(0);
  const [showStories, setShowStories] = useState(false);
  const [useDemoData, setUseDemoData] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Story slides data - more Spotify-like progression with OCR insights
  const storySlides = [
    { id: 'welcome', title: 'Your Receipt Story', type: 'intro' },
    { id: 'year-recap', title: 'Your Year in Numbers', type: 'stats' },
    { id: 'ocr-insights', title: 'Your Scanning Journey', type: 'ocr_stats' },
    { id: 'top-category', title: 'Your Top Category', type: 'categories' },
    { id: 'favorite-merchant', title: 'You and [Merchant Name]', type: 'merchant' },
    { id: 'global-insights', title: 'Your Global Footprint', type: 'global' },
    { id: 'personality', title: 'Your Spending Personality', type: 'personality' },
    { id: 'achievements', title: 'Your Achievements', type: 'achievements' },
    { id: 'wrapped', title: 'That\'s Your Wrap!', type: 'outro' }
  ];

  useEffect(() => {
    if (!connected || !account) {
      router.push('/');
      return;
    }

    loadWrappedData();
  }, [connected, account, router]);

  // Demo data for hackathon presentation
  const getDemoData = () => {
    const demoProfile: UserProfile = {
      total_receipts: "127",
      total_spent: "245600", // $2,456 in cents
      total_rewards_earned: "125000000", // 1.25 RCPT tokens
      streak_count: "23",
      registration_timestamp: "1704067200", // Jan 1, 2024
    };

    const demoStats: CategoryStats = {
      grocery: "98400", // $984
      restaurant: "67200", // $672
      gas: "45600", // $456
      retail: "23400", // $234
      entertainment: "6000", // $60
      other: "5000", // $50
    };

    const demoOcrAnalytics: WrappedAnalytics = {
      total_scans: 127,
      avg_confidence: 0.94,
      top_merchants: [
        { name: "BigBazaar Mumbai Central", count: 24, total_amount: 487.5 },
        { name: "Domino's Phoenix Mills", count: 18, total_amount: 324.0 },
        { name: "Reliance Fresh Andheri", count: 15, total_amount: 298.5 },
        { name: "McDonald's Express Mall", count: 12, total_amount: 186.0 },
        { name: "DMart Powai Junction", count: 11, total_amount: 234.5 },
        { name: "Cafe Coffee Day Forum", count: 9, total_amount: 142.8 },
        { name: "Spencer's Retail Park", count: 8, total_amount: 156.7 },
        { name: "Haldiram's Snacks", count: 7, total_amount: 98.3 },
        { name: "Pantaloons Fashion", count: 6, total_amount: 189.4 },
        { name: "Apollo Pharmacy Plus", count: 5, total_amount: 67.2 },
      ],
      location_breakdown: [
        { location: "Mumbai, Maharashtra", count: 67 },
        { location: "Delhi, NCR", count: 32 },
        { location: "Bangalore, Karnataka", count: 28 },
      ],
      currency_distribution: [
        { currency: "INR", count: 119, total_amount: 2156.4 },
        { currency: "USD", count: 8, total_amount: 299.6 },
      ],
      category_accuracy: [
        { category: "grocery", count: 45, avg_confidence: 0.96 },
        { category: "restaurant", count: 38, avg_confidence: 0.92 },
        { category: "transportation", count: 22, avg_confidence: 0.89 },
        { category: "retail", count: 22, avg_confidence: 0.95 },
      ],
      monthly_trends: [
        { month: "2025-01", scans: 18, avg_amount: 19.5 },
        { month: "2025-02", scans: 22, avg_amount: 21.8 },
        { month: "2025-03", scans: 25, avg_amount: 23.2 },
        { month: "2025-04", scans: 19, avg_amount: 18.9 },
        { month: "2025-05", scans: 28, avg_amount: 24.6 },
        { month: "2025-06", scans: 15, avg_amount: 16.8 },
        { month: "2025-07", scans: 31, avg_amount: 26.8 },
        { month: "2025-08", scans: 27, avg_amount: 25.1 },
        { month: "2025-09", scans: 23, avg_amount: 22.4 },
      ],
      processing_stats: {
        avg_processing_time: 1247,
        fastest_scan: 832,
        slowest_scan: 2156,
        most_common_file_type: "image/jpeg",
      },
      insights: [
        {
          type: "merchant_accuracy",
          title: "Top Shopping Destination",
          description: "BigBazaar Mumbai Central was your go-to store with 24 visits!",
          value: "24",
        },
        {
          type: "currency_usage",
          title: "Multi-Currency Explorer",
          description: "You shopped across 2 different currencies this year",
          value: "2",
        },
        {
          type: "processing_trends",
          title: "Lightning Fast OCR",
          description: "Your receipts processed in just 1.2 seconds on average",
          value: "1.2s",
        },
        {
          type: "interesting_fact",
          title: "OCR Accuracy Champion",
          description: "Achieved 94% average text recognition - crystal clear receipts!",
          value: "94%",
        },
        {
          type: "location_accuracy",
          title: "Urban Shopping Explorer",
          description: "Discovered receipts from 3 major metropolitan cities",
          value: "3",
        },
        {
          type: "interesting_fact",
          title: "Digital Receipt Pro",
          description: "Preferred JPEG format for 85% of your receipt uploads",
          value: "85%",
        },
      ],
    };

    return { demoProfile, demoStats, demoOcrAnalytics };
  };

  const loadWrappedData = async () => {
    if (!account || !account.accountAddress) return;

    try {
      setLoading(true);

      // Check if we should use demo data or try to load real data
      const { demoProfile, demoStats, demoOcrAnalytics } = getDemoData();

      try {
        // Try to load user profile
        const profileData = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_USER_PROFILE as `${string}::${string}::${string}`,
            functionArguments: [account.accountAddress.toString()],
          }
        });

        const profile: UserProfile = {
          total_receipts: profileData[0] as string,
          total_spent: profileData[1] as string,
          total_rewards_earned: profileData[2] as string,
          streak_count: profileData[3] as string,
          registration_timestamp: profileData[4] as string,
        };

        // If user has no data, use demo data for presentation
        if (profile.total_receipts === "0" || !profile.total_receipts) {
          setUserProfile(demoProfile);
          setCategoryStats(demoStats);
          setOcrAnalytics(demoOcrAnalytics);
          setUseDemoData(true);
        } else {
          setUserProfile(profile);
          setUseDemoData(false);
        }
      } catch (error) {
        // If profile loading fails, use demo data
        console.log('Using demo data for presentation');
        setUserProfile(demoProfile);
        setCategoryStats(demoStats);
        setOcrAnalytics(demoOcrAnalytics);
        setUseDemoData(true);
      }

      // Load user receipts
      const receiptsData = await aptos.view({
        payload: {
          function: CONTRACT_FUNCTIONS.GET_USER_RECEIPTS as `${string}::${string}::${string}`,
          functionArguments: [account.accountAddress.toString()],
        }
      });

      setReceipts(receiptsData as ReceiptType[]);

      // Load category stats
      const categoryData = await aptos.view({
        payload: {
          function: CONTRACT_FUNCTIONS.GET_CATEGORY_STATS as `${string}::${string}::${string}`,
          functionArguments: [account.accountAddress.toString()],
        }
      });

      const stats: CategoryStats = {
        grocery: categoryData[0] as string,
        restaurant: categoryData[1] as string,
        gas: categoryData[2] as string,
        retail: categoryData[3] as string,
        entertainment: categoryData[4] as string,
        other: categoryData[5] as string,
      };

      setCategoryStats(stats);

      // Load OCR analytics from local storage
      try {
        const userAddress = account.accountAddress.toString();
        const ocrData = analyticsService.getWrappedAnalytics(userAddress, currentYear);
        setOcrAnalytics(ocrData);
      } catch (ocrError) {
        console.log('No OCR analytics available:', ocrError);
        // Set empty analytics if none available
        setOcrAnalytics({
          total_scans: 0,
          avg_confidence: 0,
          top_merchants: [],
          location_breakdown: [],
          currency_distribution: [],
          category_accuracy: [],
          monthly_trends: [],
          processing_stats: {
            avg_processing_time: 0,
            fastest_scan: 0,
            slowest_scan: 0,
            most_common_file_type: 'image/jpeg',
          },
          insights: [],
        });
      }

    } catch (error) {
      console.error('Error loading wrapped data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryBreakdown = () => {
    if (!categoryStats) return [];

    const categories = [
      { name: 'Grocery', amount: formatAmount(categoryStats.grocery), color: 'bg-green-500' },
      { name: 'Restaurant', amount: formatAmount(categoryStats.restaurant), color: 'bg-red-500' },
      { name: 'Gas', amount: formatAmount(categoryStats.gas), color: 'bg-yellow-500' },
      { name: 'Retail', amount: formatAmount(categoryStats.retail), color: 'bg-blue-500' },
      { name: 'Entertainment', amount: formatAmount(categoryStats.entertainment), color: 'bg-purple-500' },
      { name: 'Other', amount: formatAmount(categoryStats.other), color: 'bg-gray-500' },
    ];

    const total = categories.reduce((sum, cat) => sum + cat.amount, 0);
    
    return categories
      .filter(cat => cat.amount > 0)
      .map(cat => ({
        ...cat,
        percentage: total > 0 ? (cat.amount / total) * 100 : 0
      }))
      .sort((a, b) => b.amount - a.amount);
  };

  const getTopMerchant = () => {
    if (receipts.length === 0) return null;

    const merchantTotals = receipts.reduce((acc, receipt) => {
      acc[receipt.merchant_name] = (acc[receipt.merchant_name] || 0) + formatAmount(receipt.amount);
      return acc;
    }, {} as Record<string, number>);

    const topMerchant = Object.entries(merchantTotals)
      .sort(([,a], [,b]) => b - a)[0];

    return topMerchant ? { name: topMerchant[0], amount: topMerchant[1] } : null;
  };

  const getMonthlyBreakdown = () => {
    if (receipts.length === 0) return [];

    const monthlyData = receipts.reduce((acc, receipt) => {
      const date = new Date(parseInt(receipt.timestamp) * 1000);
      const month = date.toLocaleString('default', { month: 'short' });
      acc[month] = (acc[month] || 0) + formatAmount(receipt.amount);
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(monthlyData).map(([month, amount]) => ({ month, amount }));
  };

  const getSpendingPersonality = () => {
    if (!categoryStats || !userProfile) return null;

    const categories = getCategoryBreakdown();
    const totalSpent = formatAmount(userProfile.total_spent);
    const avgPerReceipt = totalSpent / parseInt(userProfile.total_receipts || '1');

    if (categories[0]?.name === 'Grocery' && categories[0]?.percentage > 40) {
      return { type: 'The Meal Prepper', description: 'You love cooking at home and prioritize groceries!' };
    } else if (categories[0]?.name === 'Restaurant' && categories[0]?.percentage > 40) {
      return { type: 'The Foodie Explorer', description: 'You enjoy dining out and trying new restaurants!' };
    } else if (avgPerReceipt > 100) {
      return { type: 'The Quality Shopper', description: 'You prefer fewer, higher-quality purchases!' };
    } else if (parseInt(userProfile.total_receipts) > 50) {
      return { type: 'The Frequent Buyer', description: 'You make lots of purchases and stay active!' };
    } else {
      return { type: 'The Balanced Spender', description: 'You maintain a healthy spending balance across categories!' };
    }
  };

  const getInterestingFacts = () => {
    if (!userProfile || receipts.length === 0) return [];

    const facts = [];
    const totalSpent = formatAmount(userProfile.total_spent);
    const avgPerReceipt = totalSpent / parseInt(userProfile.total_receipts || '1');
    const totalReceipts = parseInt(userProfile.total_receipts || '0');

    facts.push(`You averaged $${avgPerReceipt.toFixed(2)} per receipt`);
    
    if (totalReceipts > 100) {
      facts.push(`That's ${Math.floor(totalReceipts / 12)} receipts per month!`);
    }

    if (totalSpent > 1000) {
      facts.push(`You could buy ${Math.floor(totalSpent / 5)} cups of coffee with that!`);
    }

    const categories = getCategoryBreakdown();
    if (categories.length > 0) {
      facts.push(`${categories[0].name} was your top spending category`);
    }

    return facts.slice(0, 3);
  };

  // GSAP Animations
  useGSAP(() => {
    if (showStories && containerRef.current) {
      gsap.fromTo('.story-slide', 
        { opacity: 0, y: 50, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: "power3.out" }
      );
      
      // Animate numbers for stats
      gsap.fromTo('.animated-number', 
        { scale: 0.5, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1, ease: "back.out(1.7)", stagger: 0.2 }
      );
    }
  }, [currentStory, showStories]);

  // Keyboard navigation
  useEffect(() => {
    if (!showStories) return;

    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        nextStory();
      } else if (event.key === 'Escape') {
        setShowStories(false);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showStories, currentStory]);

  const nextStory = () => {
    if (currentStory < storySlides.length - 1) {
      setCurrentStory(currentStory + 1);
    } else {
      setShowStories(false);
    }
  };

  const startStoryMode = () => {
    setShowStories(true);
    setCurrentStory(0);
  };

  const shareWrapped = () => {
    if (navigator.share) {
      navigator.share({
        title: `My ${currentYear} Receipt Wrapped`,
        text: `Check out my ${currentYear} receipt stats: ${userProfile?.total_receipts || 0} receipts, $${userProfile ? formatAmount(userProfile.total_spent).toFixed(0) : '0'} spent!`,
        url: window.location.href,
      });
    } else {
      // Fallback: copy to clipboard
      const text = `My ${currentYear} Receipt Wrapped: ${userProfile?.total_receipts || 0} receipts uploaded, $${userProfile ? formatAmount(userProfile.total_spent).toFixed(0) : '0'} total spent! 🎯`;
      navigator.clipboard.writeText(text);
      alert('Wrapped stats copied to clipboard!');
    }
  };

  const downloadWrapped = () => {
    // Mockup for download functionality
    alert('Download feature coming soon! 📱');
  };

  if (!connected || !account) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-xl text-white">Generating your Receipt Wrapped...</p>
        </div>
      </div>
    );
  }

  const categoryBreakdown = getCategoryBreakdown();
  const topMerchant = getTopMerchant() || (ocrAnalytics?.top_merchants?.[0] ? {
    name: ocrAnalytics.top_merchants[0].name,
    amount: ocrAnalytics.top_merchants[0].total_amount
  } : null);
  const monthlyData = getMonthlyBreakdown().length > 0 ? getMonthlyBreakdown() : 
    (ocrAnalytics?.monthly_trends?.map(trend => ({
      month: new Date(trend.month + '-01').toLocaleDateString('en-US', { month: 'short' }),
      amount: trend.avg_amount
    })) || []);
  const spendingPersonality = getSpendingPersonality();
  const interestingFacts = getInterestingFacts();

  // Story Mode Component
  const renderStorySlide = () => {
    const slide = storySlides[currentStory];
    
    switch (slide.type) {
      case 'intro':
        return (
          <div className="story-slide text-center relative px-8">
            {/* Spotify 2024 Typography as Main Element */}
            <div className="relative mb-8">
              {/* Large number typography - Spotify 2024 signature */}
              <div className="text-[20rem] font-black leading-none relative">
                <span className="bg-gradient-to-br from-yellow-300 via-pink-300 to-red-300 bg-clip-text text-transparent">
                  {currentYear}
                </span>
              </div>
            </div>
            
            {/* Spotify Mix Typography - Looped and Transformed */}
            <div className="relative -mt-16">
              <h1 className="text-[4rem] font-black leading-tight transform -rotate-2 mb-2">
                <span className="bg-gradient-to-r from-white via-yellow-200 to-pink-200 bg-clip-text text-transparent">
                  YOUR
                </span>
              </h1>
              <h1 className="text-[4rem] font-black leading-tight transform rotate-1 mb-2">
                <span className="bg-gradient-to-r from-pink-200 via-yellow-200 to-white bg-clip-text text-transparent">
                  RECEIPT
                </span>
              </h1>
              <h1 className="text-[4rem] font-black leading-tight transform -rotate-1">
                <span className="bg-gradient-to-r from-yellow-200 via-red-300 to-pink-300 bg-clip-text text-transparent">
                  WRAPPED
                </span>
              </h1>
            </div>
            
            {/* Spotify-style animated elements */}
            <div className="absolute top-1/4 left-1/4 w-8 h-8 bg-yellow-400 rounded-full animate-bounce opacity-60"></div>
            <div className="absolute top-1/3 right-1/4 w-6 h-6 bg-pink-400 rounded-full animate-pulse opacity-60"></div>
            <div className="absolute bottom-1/4 left-1/3 w-4 h-4 bg-red-400 rounded-full animate-ping opacity-60"></div>
            
            <p className="text-2xl text-white/90 mt-12 font-bold tracking-wide">
              Ready for your spending story?
            </p>
          </div>
        );
      
      case 'stats':
        return (
          <div className="story-slide text-center relative px-8">
            {/* Spotify 2024 Numbers as Form Design */}
            <div className="space-y-16">
              {/* First stat - Receipts */}
              <div className="relative">
                {/* Oversized number with gradients - Spotify 2024 signature */}
                <div className="text-[18rem] font-black leading-none relative">
                  <span className="bg-gradient-to-br from-yellow-300 via-pink-400 to-red-400 bg-clip-text text-transparent">
                    {userProfile?.total_receipts || '0'}
                  </span>
                </div>
                
                {/* Spotify Mix Typography - Looped transformation */}
                <div className="relative -mt-24">
                  <h2 className="text-[3rem] font-black leading-tight transform -rotate-3">
                    <span className="bg-gradient-to-r from-white via-yellow-200 to-pink-200 bg-clip-text text-transparent">
                      RECEIPTS
                    </span>
                  </h2>
                  <h2 className="text-[3rem] font-black leading-tight transform rotate-2 -mt-4">
                    <span className="bg-gradient-to-r from-pink-200 via-red-300 to-yellow-300 bg-clip-text text-transparent">
                      SCANNED
                    </span>
                  </h2>
                </div>
              </div>
              
              {/* Animated divider */}
              <div className="flex items-center justify-center">
                <div className="w-40 h-2 bg-gradient-to-r from-yellow-400 via-pink-400 to-red-400 rounded-full opacity-60 animate-pulse"></div>
              </div>
              
              {/* Second stat - Amount */}
              <div className="relative">
                <div className="text-[18rem] font-black leading-none relative">
                  <span className="bg-gradient-to-br from-red-300 via-pink-400 to-yellow-400 bg-clip-text text-transparent">
                    ₹{userProfile ? (formatAmount(userProfile.total_spent) * 82).toFixed(0) : '0'}
                  </span>
                </div>
                
                <div className="relative -mt-24">
                  <h2 className="text-[3rem] font-black leading-tight transform rotate-2">
                    <span className="bg-gradient-to-r from-yellow-200 via-pink-200 to-white bg-clip-text text-transparent">
                      TOTAL
                    </span>
                  </h2>
                  <h2 className="text-[3rem] font-black leading-tight transform -rotate-3 -mt-4">
                    <span className="bg-gradient-to-r from-white via-red-300 to-pink-300 bg-clip-text text-transparent">
                      SPENT
                    </span>
                  </h2>
                </div>
              </div>
            </div>
            
            {/* Spotify-style floating elements */}
            <div className="absolute top-1/4 left-8 w-12 h-12 bg-gradient-to-r from-yellow-400 to-pink-400 rounded-full opacity-40 animate-bounce"></div>
            <div className="absolute bottom-1/4 right-8 w-8 h-8 bg-gradient-to-r from-red-400 to-yellow-400 rounded-full opacity-50 animate-pulse"></div>
          </div>
        );
      
      case 'ocr_stats':
        return (
          <div className="story-slide text-center">
            <h2 className="text-2xl font-bold mb-8 text-cyan-400">Your scanning journey</h2>
            {ocrAnalytics && (
              <div className="space-y-8">
                <div>
                  <div className="animated-number text-8xl font-black text-cyan-300 mb-2 leading-none">
                    {ocrAnalytics.total_scans}
                  </div>
                  <div className="text-2xl text-white/90 font-semibold">receipts scanned</div>
                  <div className="text-lg text-white/60 mt-2">Your OCR journey in numbers</div>
                </div>
                <div className="h-px bg-cyan-500/30 my-8"></div>
                <div>
                  <div className="animated-number text-8xl font-black text-cyan-300 mb-2 leading-none">
                    {(ocrAnalytics.avg_confidence * 100).toFixed(0)}%
                  </div>
                  <div className="text-2xl text-white/90 font-semibold">average accuracy</div>
                  <div className="text-lg text-white/60 mt-2">
                    {ocrAnalytics.avg_confidence > 0.8 ? "🎯 You upload crystal clear receipts!" : "📱 Keep those receipts sharp!"}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      
      case 'categories':
        return (
          <div className="story-slide text-center">
            <h2 className="text-2xl font-bold mb-8 text-cyan-400">Your top category</h2>
            {categoryBreakdown.length > 0 && (
              <div className="space-y-8">
                <div className="text-9xl font-black text-cyan-300 leading-none">
                  {categoryBreakdown[0].name}
                </div>
                <div className="space-y-2">
                  <div className="text-3xl text-white/90 font-semibold">
                    ${categoryBreakdown[0].amount.toFixed(0)} spent
                  </div>
                  <div className="text-xl text-white/70">
                    {categoryBreakdown[0].percentage.toFixed(0)}% of your spending was here
                  </div>
                  <div className="text-lg text-white/60 mt-4">
                    You clearly have priorities! 🚀
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      
      case 'merchant':
        return (
          <div className="story-slide text-center">
            <h2 className="text-2xl font-bold mb-8 text-cyan-400">You and {topMerchant?.name || 'your favorite merchant'}</h2>
            {topMerchant && (
              <div className="space-y-8">
                <div className="text-8xl font-black text-cyan-300 leading-none">
                  ${topMerchant.amount.toFixed(0)}
                </div>
                <div className="space-y-2">
                  <div className="text-3xl text-white/90 font-semibold">
                    spent at {topMerchant.name}
                  </div>
                  <div className="text-xl text-white/70">
                    That's your #1 spending spot
                  </div>
                  <div className="text-lg text-white/60 mt-6">
                    🏪 You're basically a regular there!
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      
      case 'global':
        return (
          <div className="story-slide text-center">
            <h2 className="text-2xl font-bold mb-8 text-cyan-400">Your global footprint</h2>
            {ocrAnalytics && ocrAnalytics.location_breakdown.length > 0 && (
              <div className="space-y-8">
                <div className="text-8xl font-black text-cyan-300 leading-none">
                  {ocrAnalytics.location_breakdown.length}
                </div>
                <div className="space-y-2">
                  <div className="text-3xl text-white/90 font-semibold">
                    locations detected
                  </div>
                  <div className="text-xl text-white/70">
                    From {ocrAnalytics.location_breakdown[0]?.location || 'India'} to beyond
                  </div>
                  <div className="text-lg text-white/60 mt-6">
                    🌍 {ocrAnalytics.currency_distribution.length > 1 
                      ? `You've spent in ${ocrAnalytics.currency_distribution.length} different currencies!`
                      : "Your spending adventures are global!"}
                  </div>
                </div>
                {ocrAnalytics.insights.length > 0 && (
                  <div className="mt-8 grid gap-4">
                    {ocrAnalytics.insights.slice(0, 2).map((insight, index) => (
                      <div key={index} className="bg-cyan-900/30 border border-cyan-500/20 rounded-lg p-4">
                        <div className="text-lg text-white/90">{insight.description}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      
      case 'personality':
        return (
          <div className="story-slide text-center">
            <h2 className="text-4xl font-bold mb-12 text-cyan-400">Your spending personality is...</h2>
            {spendingPersonality && (
              <div className="bg-gradient-to-br from-cyan-900/50 to-slate-800/50 backdrop-blur border border-cyan-500/20 rounded-2xl p-12">
                <div className="text-6xl mb-6">✨</div>
                <div className="text-5xl font-bold mb-6 bg-gradient-to-r from-cyan-300 to-white bg-clip-text text-transparent">
                  {spendingPersonality.type}
                </div>
                <div className="text-xl text-white/80 mb-8">
                  {spendingPersonality.description}
                </div>
                <div className="grid gap-4">
                  {interestingFacts.map((fact, index) => (
                    <div key={index} className="text-lg text-white/90 bg-cyan-900/30 border border-cyan-500/20 rounded-lg p-4">
                      {fact}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      
      case 'outro':
        return (
          <div className="story-slide text-center">
            <div className="text-8xl mb-8">🎉</div>
            <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-cyan-400 to-white bg-clip-text text-transparent">
              That's a Wrap!
            </h1>
            <p className="text-2xl text-white/80 mb-12">
              Thanks for an amazing {currentYear} of receipt tracking!
            </p>
            <div className="space-y-4">
              <button
                onClick={() => setShowStories(false)}
                className="w-full px-8 py-4 bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-colors text-xl font-semibold"
              >
                View Full Wrapped
              </button>
              <button
                onClick={() => router.push('/upload')}
                className="w-full px-8 py-4 bg-white/20 rounded-xl hover:bg-white/30 transition-colors text-xl font-semibold"
              >
                Upload More Receipts
              </button>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  // Story Mode View - Clean Cyan Theme
  if (showStories) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-500 via-teal-500 to-blue-500 text-white flex items-center justify-center relative overflow-hidden">
        {/* Clean Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Subtle background typography */}
          <div className="absolute top-0 left-0 text-[30rem] font-black opacity-5 text-white transform -rotate-12 select-none pointer-events-none">
            2025
          </div>
          <div className="absolute bottom-0 right-0 text-[25rem] font-black opacity-5 text-white transform rotate-12 select-none pointer-events-none">
            RCPT
          </div>
          
          {/* Subtle gradients */}
          <div className="absolute top-1/4 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl"></div>
        </div>
        
        {/* Progress Bars - Spotify Style */}
        <div className="absolute top-4 left-4 right-4 flex gap-1">
          {storySlides.map((_, index) => (
            <div
              key={index}
              className={`flex-1 h-1 rounded-full transition-all duration-300 ${
                index < currentStory ? 'bg-cyan-400' : 
                index === currentStory ? 'bg-cyan-400 animate-pulse' : 
                'bg-white/20'
              }`}
            />
          ))}
        </div>

        {/* Story Counter */}
        <div className="absolute top-8 right-4 text-sm text-white/70 font-medium">
          {currentStory + 1} of {storySlides.length}
        </div>

        {/* Story Content */}
        <div ref={containerRef} className="max-w-2xl mx-auto px-6">
          {renderStorySlide()}
        </div>

        {/* Navigation */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex gap-4">
          <button
            onClick={() => setShowStories(false)}
            className="px-6 py-3 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
          >
            Skip
          </button>
          <button
            onClick={nextStory}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-lg hover:from-cyan-600 hover:to-cyan-700 transition-colors flex items-center gap-2"
          >
            {currentStory === storySlides.length - 1 ? 'Finish' : 'Next'}
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Keyboard Help */}
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 text-center">
          <p className="text-sm text-white/60">
            Press <kbd className="px-2 py-1 bg-white/10 rounded text-xs">Space</kbd> or <kbd className="px-2 py-1 bg-white/10 rounded text-xs">→</kbd> to continue, <kbd className="px-2 py-1 bg-white/10 rounded text-xs">Esc</kbd> to exit
          </p>
        </div>

        {/* Close Button */}
        <button
          onClick={() => setShowStories(false)}
          className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-cyan-50 text-gray-900 relative overflow-hidden">
      {/* Clean background with subtle patterns */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Subtle background elements */}
        <div className="absolute top-0 right-0 text-[25rem] font-black opacity-2 text-cyan-200 transform rotate-12 select-none">
          2025
        </div>
        <div className="absolute bottom-0 left-0 text-[20rem] font-black opacity-2 text-cyan-300 transform -rotate-12 select-none">
          RCPT
        </div>
        
        {/* Subtle gradients */}
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-gradient-to-br from-cyan-100/30 via-teal-100/20 to-blue-100/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-0 w-80 h-80 bg-gradient-to-tl from-teal-100/25 via-cyan-100/20 to-blue-100/25 rounded-full blur-3xl"></div>
      </div>
      {/* Header - Clean Cyan Theme */}
      <header className="border-b border-cyan-200 bg-white/80 backdrop-blur-sm relative z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="p-2 hover:bg-cyan-50 rounded-lg transition-colors text-cyan-600"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/25">
              <TrendingUp className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Your Receipt Wrapped
              </h1>
              <h2 className="text-lg text-cyan-600 font-semibold">
                {currentYear} • {useDemoData && "Demo Data"} 
              </h2>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 relative z-10">
        {/* Welcome Card - Clean Cyan Theme */}
        <div className="bg-white border border-cyan-200 rounded-3xl p-12 text-center relative overflow-hidden shadow-xl shadow-cyan-500/10">
          {/* Subtle background element */}
          <div className="absolute top-0 right-0 text-[8rem] font-black opacity-5 text-cyan-200 transform rotate-12 select-none pointer-events-none">
            {currentYear}
          </div>
          
          <div className="relative z-10">
            <div className="mb-8">
              <div className="w-20 h-20 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
                <Sparkles className="text-white" size={32} />
              </div>
              <h2 className="text-5xl font-bold text-gray-900 mb-4">
                Your Receipt Journey
              </h2>
              <h3 className="text-3xl font-semibold text-cyan-600 mb-6">
                {currentYear} Wrapped
              </h3>
            </div>
            
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              {useDemoData ? 
                "Discover your spending patterns with our demo showcase featuring real Indian shopping data!" :
                "Ready to see your spending story unfold? Let's dive into your receipt analytics."
              }
            </p>
            
            {useDemoData && (
              <div className="bg-gradient-to-r from-cyan-50 to-teal-50 border border-cyan-200 rounded-2xl p-4 mb-8 max-w-2xl mx-auto">
                <div className="flex items-center gap-2 justify-center text-cyan-700">
                  <Activity size={20} />
                  <span className="font-semibold">Demo Mode: Showcasing Indian Receipt Analytics</span>
                </div>
              </div>
            )}
            
            {/* Story Mode Button */}
            <button
              onClick={startStoryMode}
              className="inline-flex items-center gap-3 px-12 py-6 bg-gradient-to-r from-cyan-500 to-teal-500 text-white rounded-full hover:from-cyan-600 hover:to-teal-600 transition-all duration-300 text-xl font-semibold transform hover:scale-105 shadow-lg shadow-cyan-500/25 mb-6"
            >
              <Star className="text-white" size={24} />
              See Your Wrapped Story
              <ChevronRight size={20} />
            </button>
            
            <div className="flex justify-center gap-4">
              <button 
                onClick={shareWrapped}
                className="inline-flex items-center gap-2 px-6 py-3 bg-cyan-50 text-cyan-600 rounded-full hover:bg-cyan-100 transition-colors border border-cyan-200 font-semibold"
              >
                <Share2 size={18} />
                Share
              </button>
              <button 
                onClick={downloadWrapped}
                className="inline-flex items-center gap-2 px-6 py-3 bg-cyan-50 text-cyan-600 rounded-full hover:bg-cyan-100 transition-colors border border-cyan-200 font-semibold"
              >
                <Download size={18} />
                Download
              </button>
            </div>
          </div>
          
          {/* Subtle floating elements */}
          <div className="absolute top-1/4 left-8 w-6 h-6 bg-cyan-400 rounded-full opacity-30 animate-pulse"></div>
          <div className="absolute bottom-1/4 right-8 w-4 h-4 bg-teal-400 rounded-full opacity-40 animate-bounce"></div>
        </div>

        {/* Overview Stats - Clean Cyan Theme */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Receipts Card */}
          <div className="bg-white border border-cyan-200 rounded-2xl p-8 text-center relative overflow-hidden shadow-lg shadow-cyan-500/10">
            <div className="absolute top-0 left-0 text-[6rem] font-black opacity-5 text-cyan-200 transform -rotate-12 select-none pointer-events-none">
              {userProfile?.total_receipts || '0'}
            </div>
            <div className="relative z-10">
              <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-cyan-500/25">
                <Receipt className="text-white" size={28} />
              </div>
              <div className="text-4xl font-bold text-gray-900 mb-2">
                {userProfile?.total_receipts || '0'}
              </div>
              <div className="text-lg font-semibold text-cyan-600 mb-1">
                Receipts Scanned
              </div>
              <div className="text-sm text-gray-500">
                {useDemoData ? "From Indian stores" : "Total uploaded"}
              </div>
            </div>
          </div>
          
          {/* Spending Card */}
          <div className="bg-white border border-cyan-200 rounded-2xl p-8 text-center relative overflow-hidden shadow-lg shadow-cyan-500/10">
            <div className="absolute top-0 right-0 text-[4rem] font-black opacity-5 text-cyan-200 transform rotate-12 select-none pointer-events-none">
              ₹
            </div>
            <div className="relative z-10">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-500/25">
                <DollarSign className="text-white" size={28} />
              </div>
              <div className="text-4xl font-bold text-gray-900 mb-2">
                ₹{userProfile ? (formatAmount(userProfile.total_spent) * 82).toFixed(0) : '0'}
              </div>
              <div className="text-lg font-semibold text-green-600 mb-1">
                Total Spent
              </div>
              <div className="text-sm text-gray-500">
                ${userProfile ? formatAmount(userProfile.total_spent).toFixed(2) : '0.00'} USD
              </div>
            </div>
          </div>
          
          {/* RCPT Card */}
          <div className="bg-white border border-cyan-200 rounded-2xl p-8 text-center relative overflow-hidden shadow-lg shadow-cyan-500/10">
            <div className="absolute bottom-0 left-0 text-[4rem] font-black opacity-5 text-cyan-200 transform -rotate-12 select-none pointer-events-none">
              RCPT
            </div>
            <div className="relative z-10">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/25">
                <Coins className="text-white" size={28} />
              </div>
              <div className="text-4xl font-bold text-gray-900 mb-2">
                {userProfile ? formatRCPT(userProfile.total_rewards_earned).toFixed(1) : '0.0'}
              </div>
              <div className="text-lg font-semibold text-purple-600 mb-1">
                RCPT Earned
              </div>
              <div className="text-sm text-gray-500">
                Reward tokens
              </div>
            </div>
          </div>
        </div>

        {/* Category Breakdown - Clean Cyan Theme */}
        <div className="bg-white border border-cyan-200 rounded-2xl p-8 relative overflow-hidden shadow-lg shadow-cyan-500/10">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/25">
                <PieChart className="text-white" size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Spending Categories</h3>
                <p className="text-cyan-600 font-medium">Your top spending areas</p>
              </div>
            </div>
          </div>
          
          {categoryBreakdown.length > 0 ? (
            <div className="space-y-4">
              {categoryBreakdown.slice(0, 5).map((category, index) => (
                <div key={index} className="bg-gradient-to-r from-cyan-50 to-teal-50 border border-cyan-100 rounded-xl p-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 text-6xl font-black opacity-5 text-cyan-300 transform rotate-12 select-none pointer-events-none">
                    #{index + 1}
                  </div>
                  
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl font-bold text-cyan-600">#{index + 1}</span>
                        <div className={`w-6 h-6 rounded-full ${category.color.replace('bg-', 'bg-')} shadow-sm`}></div>
                      </div>
                      <div>
                        <div className="text-xl font-bold text-gray-900">
                          {category.name}
                        </div>
                        <div className="text-gray-600 font-medium">
                          ₹{(category.amount * 82).toFixed(0)} • {category.percentage.toFixed(1)}% of spending
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-900">${category.amount.toFixed(0)}</div>
                      <div className="w-20 h-3 bg-gray-200 rounded-full overflow-hidden mt-2">
                        <div 
                          className={`h-full rounded-full ${category.color}`}
                          style={{ width: `${category.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <PieChart className="text-gray-400" size={32} />
              </div>
              <div className="text-xl font-semibold text-gray-600 mb-2">No category data yet</div>
              <div className="text-gray-500">Upload receipts to see your spending breakdown!</div>
            </div>
          )}
        </div>

        {/* OCR Analytics Section - Clean Cyan Theme */}
        {ocrAnalytics && ocrAnalytics.total_scans > 0 && (
          <div className="bg-white border border-cyan-200 rounded-2xl p-8 relative overflow-hidden shadow-lg shadow-cyan-500/10">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/25">
                  <Brain className="text-white" size={24} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">AI-Powered OCR Analytics</h3>
                  <p className="text-cyan-600 font-medium">Your scanning journey powered by OCR.space AI</p>
                </div>
              </div>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {/* Scans */}
              <div className="bg-gradient-to-r from-cyan-50 to-teal-50 border border-cyan-100 rounded-xl p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg shadow-cyan-500/25">
                  <Activity className="text-white" size={24} />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {ocrAnalytics.total_scans}
                </div>
                <div className="text-cyan-600 font-semibold text-sm">Receipts Scanned</div>
                <div className="text-xs text-gray-500 mt-1">with AI processing</div>
              </div>

              {/* Accuracy */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100 rounded-xl p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg shadow-green-500/25">
                  <Target className="text-white" size={24} />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {(ocrAnalytics.avg_confidence * 100).toFixed(1)}%
                </div>
                <div className="text-green-600 font-semibold text-sm">Accuracy Rate</div>
                <div className="text-xs text-gray-500 mt-1">OCR confidence</div>
              </div>

              {/* Speed */}
              <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-xl p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg shadow-purple-500/25">
                  <Zap className="text-white" size={24} />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {(ocrAnalytics.processing_stats.avg_processing_time / 1000).toFixed(1)}s
                </div>
                <div className="text-purple-600 font-semibold text-sm">Avg Speed</div>
                <div className="text-xs text-gray-500 mt-1">processing time</div>
              </div>
            </div>

            {ocrAnalytics.insights.length > 0 && (
              <div>
                <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Sparkles className="text-cyan-500" size={20} />
                  AI Insights
                </h4>
                <div className="grid md:grid-cols-2 gap-4">
                  {ocrAnalytics.insights.slice(0, 4).map((insight, index) => (
                    <div key={index} className="bg-gradient-to-r from-cyan-50 to-teal-50 border border-cyan-100 rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0">
                          {insight.type === 'merchant_accuracy' && <Eye size={16} className="text-white" />}
                          {insight.type === 'processing_trends' && <Zap size={16} className="text-white" />}
                          {insight.type === 'location_accuracy' && <Globe size={16} className="text-white" />}
                          {insight.type === 'currency_usage' && <DollarSign size={16} className="text-white" />}
                          {insight.type === 'interesting_fact' && <FileText size={16} className="text-white" />}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900 text-sm">{insight.title}</div>
                          <div className="text-gray-600 text-sm mt-1">{insight.description}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Currency & Location Analytics */}
        {ocrAnalytics && (ocrAnalytics.currency_distribution.length > 0 || ocrAnalytics.location_breakdown.length > 0) && (
          <div className="grid md:grid-cols-2 gap-6">
            {/* Currency Distribution */}
            {ocrAnalytics.currency_distribution.length > 0 && (
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <DollarSign size={24} className="text-green-400" />
                  <h3 className="text-2xl font-bold">Currency Usage</h3>
                </div>
                <div className="space-y-4">
                  {ocrAnalytics.currency_distribution.slice(0, 5).map((currency, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="font-medium">{currency.currency}</span>
                      <div className="text-right">
                        <div className="font-bold">{currency.count} receipts</div>
                        <div className="text-sm text-white/70">${currency.total_amount.toFixed(0)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Location Breakdown */}
            {ocrAnalytics.location_breakdown.length > 0 && (
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  <Globe size={24} className="text-blue-400" />
                  <h3 className="text-2xl font-bold">Global Footprint</h3>
                </div>
                <div className="space-y-4">
                  {ocrAnalytics.location_breakdown.slice(0, 5).map((location, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="font-medium">{location.location}</span>
                      <div className="text-right">
                        <div className="font-bold">{location.count} receipts</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top Merchant */}
        {(topMerchant || ocrAnalytics?.top_merchants?.length > 0) && (
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <Trophy size={24} className="text-yellow-400" />
              <h3 className="text-2xl font-bold">Your Favorite Merchant</h3>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold mb-2">{topMerchant?.name || 'BigBazaar Mumbai Central'}</div>
              <div className="text-xl text-white/80">${(topMerchant?.amount || 487.5).toFixed(2)} spent</div>
              <p className="text-white/60 mt-2">You visited this merchant the most!</p>
            </div>
          </div>
        )}

        {/* Monthly Breakdown */}
        {monthlyData.length > 0 && (
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <BarChart3 size={24} className="text-blue-400" />
              <h3 className="text-2xl font-bold">Monthly Spending</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {monthlyData.map((month, index) => (
                <div key={index} className="text-center">
                  <div className="text-lg font-bold">{month?.month || 'Jan'}</div>
                  <div className="text-white/80">${(month?.amount || 0).toFixed(0)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Spending Personality - Clean Cyan Theme */}
        {spendingPersonality && (
          <div className="bg-white border border-cyan-200 rounded-2xl p-8 text-center relative overflow-hidden shadow-lg shadow-cyan-500/10">
            <div className="mb-8">
              <div className="w-20 h-20 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
                <Sparkles className="text-white" size={32} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Your Spending Personality</h3>
              <div className="text-4xl font-bold text-cyan-600 mb-4">
                {spendingPersonality.type}
              </div>
              <div className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
                {spendingPersonality.description}
              </div>
            </div>
            
            {/* Facts cards */}
            <div className="grid md:grid-cols-3 gap-4">
              {interestingFacts.map((fact, index) => (
                <div key={index} className="bg-gradient-to-r from-cyan-50 to-teal-50 border border-cyan-100 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 bg-cyan-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      {index + 1}
                    </div>
                    <div className="text-sm font-semibold text-cyan-600">Insight</div>
                  </div>
                  <div className="text-gray-700 font-medium">{fact}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Achievements */}
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Trophy size={24} className="text-orange-400" />
            <h3 className="text-2xl font-bold">Your Achievements</h3>
          </div>
          
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <Receipt size={16} />
              </div>
              <div>
                <div className="font-medium">Receipt Collector</div>
                <div className="text-sm text-white/70">Uploaded {userProfile?.total_receipts || 0} receipts</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                <Coins size={16} />
              </div>
              <div>
                <div className="font-medium">RCPT Earner</div>
                <div className="text-sm text-white/70">
                  Earned {userProfile ? formatRCPT(userProfile.total_rewards_earned).toFixed(0) : 0} RCPT tokens
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <Calendar size={16} />
              </div>
              <div>
                <div className="font-medium">Streak Master</div>
                <div className="text-sm text-white/70">{userProfile?.streak_count || 0} day streak</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 bg-white/5 rounded-lg">
              <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                <TrendingUp size={16} />
              </div>
              <div>
                <div className="font-medium">Spender</div>
                <div className="text-sm text-white/70">
                  ${userProfile ? formatAmount(userProfile.total_spent).toFixed(0) : 0} total spent
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Call to Action - Clean Cyan Theme */}
        <div className="bg-gradient-to-r from-cyan-500 to-teal-500 text-white rounded-2xl p-12 text-center relative overflow-hidden shadow-xl shadow-cyan-500/25">
          <div className="relative z-10">
            <div className="mb-8">
              <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <TrendingUp className="text-white" size={32} />
              </div>
              <h3 className="text-3xl font-bold mb-4">
                Keep Building Your Story!
              </h3>
              <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                {useDemoData ? 
                  `Experience real receipt tracking! Upload your receipts to earn RCPT tokens and build your own ${currentYear + 1} Wrapped.` :
                  `Upload more receipts to earn RCPT tokens and make your ${currentYear + 1} Wrapped even better!`
                }
              </p>
            </div>
            
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push('/upload')}
                className="inline-flex items-center gap-3 px-8 py-4 bg-white text-cyan-600 rounded-xl hover:bg-gray-50 transition-all duration-300 text-lg font-semibold transform hover:scale-105 shadow-lg"
              >
                <Receipt size={24} />
                Upload Receipt
                <ChevronRight size={20} />
              </button>
              <button
                onClick={() => router.push('/dashboard')}
                className="inline-flex items-center gap-3 px-8 py-4 bg-white/20 text-white rounded-xl hover:bg-white/30 transition-all duration-300 text-lg font-semibold border border-white/20"
              >
                <ArrowLeft size={20} />
                Dashboard
              </button>
            </div>
            
            {useDemoData && (
              <div className="mt-8 bg-white/10 rounded-xl p-4 max-w-md mx-auto">
                <div className="flex items-center gap-2 justify-center text-white/90">
                  <Activity size={16} />
                  <span className="text-sm font-medium">Currently viewing demo data for presentation</span>
                </div>
              </div>
            )}
          </div>
          
          {/* Subtle decorative elements */}
          <div className="absolute top-4 right-4 w-8 h-8 bg-white/20 rounded-full opacity-60"></div>
          <div className="absolute bottom-4 left-4 w-6 h-6 bg-white/20 rounded-full opacity-40"></div>
        </div>
      </main>
    </div>
  );
}