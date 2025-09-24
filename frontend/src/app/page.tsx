'use client'

import { useState, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  Receipt,
  ShoppingBag,
  CreditCard,
  Upload,
  CheckCircle,
  Award,
  TrendingUp,
  Sparkles,
  Coins,
  Wallet,
  Zap,
  Trophy,
  Gift,
  Star,
  ArrowRight,
  Globe,
  Users,
  DollarSign
} from 'lucide-react'
import { useWallet } from "@/lib/wallet-context"
import { useRouter } from 'next/navigation'

const greetings = [
  { text: "Welcome", icon: <Zap size={60} /> },
  { text: "Start Earning", icon: <Coins size={60} /> },
  { text: "Upload Receipts", icon: <Receipt size={60} /> },
  { text: "Get Rewards", icon: <Trophy size={60} /> },
  { text: "Join RCPT", icon: <Sparkles size={60} /> }
]

function LoadingScreen() {
  const [currentGreeting, setCurrentGreeting] = useState(0)
  const greetingRef = useRef<HTMLDivElement>(null)
  const iconRef = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const interval = setInterval(() => {
      setCurrentGreeting((prev) => (prev + 1) % greetings.length)
    }, 800)

    // Animate greeting text and icon
    gsap.fromTo(greetingRef.current, 
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }
    )

    gsap.fromTo(iconRef.current,
      { scale: 0, rotation: -180 },
      { scale: 1, rotation: 0, duration: 0.7, ease: "back.out(1.7)" }
    )

    return () => clearInterval(interval)
  }, [currentGreeting])

  return (
    <div className="fixed inset-0 bg-white flex items-center justify-center z-50">
      <div className="text-center">
        <div ref={iconRef} className="flex justify-center mb-8 text-cyan-600">
          {greetings[currentGreeting].icon}
        </div>
        <div ref={greetingRef} className="font-bold text-6xl text-gray-900">
          {greetings[currentGreeting].text}
        </div>
      </div>
    </div>
  )
}

// Landing Page Component
function LandingPageComponent({ 
  onEnterDashboard, 
  totalReceipts = 1250, 
  totalRewards = 12600 
}: { 
  onEnterDashboard: () => void,
  totalReceipts?: number,
  totalRewards?: number 
}) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [email, setEmail] = useState('')

  useEffect(() => {
    setIsLoaded(true)
  }, [])

  useGSAP(() => {
    if (isLoaded) {
      gsap.fromTo('.hero-content', 
        { opacity: 0, y: 100 },
        { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }
      )
    }
  }, [isLoaded])

  return (
    <div className="min-h-screen bg-white text-gray-900 overflow-hidden relative">
      
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-white/90 backdrop-blur-md border-b border-cyan-100">
        <div className="container mx-auto px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/25">
                <Receipt className="text-white" size={28} />
              </div>
              <div>
                <span className="text-2xl font-bold text-gray-900">Aptos Receipts</span>
                <p className="text-xs text-cyan-600 font-medium">Blockchain Rewards</p>
              </div>
            </div>
            
            <div className="hidden md:flex items-center gap-8 text-sm">
              <span className="text-gray-700 hover:text-cyan-600 transition-colors cursor-pointer font-medium">features</span>
              <span className="text-gray-700 hover:text-cyan-600 transition-colors cursor-pointer font-medium">rewards</span>
              <span className="text-gray-700 hover:text-cyan-600 transition-colors cursor-pointer font-medium">how it works</span>
              <span className="text-gray-700 hover:text-cyan-600 transition-colors cursor-pointer font-medium">about</span>
            </div>

            <button
              onClick={onEnterDashboard}
              className="bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white px-6 py-3 rounded-xl transition-all duration-300 shadow-lg shadow-cyan-500/25 font-semibold"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-50/30 to-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNlNmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=')] opacity-40"></div>
      </div>

      {/* Blur Circle Background */}
      <div className="fixed top-20 right-20 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl"></div>

      {/* Hero Section */}
      <section className="min-h-screen flex items-center justify-center px-6 pt-20">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <div className="hero-content">
              <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight">
                Turn every receipt into 
                <span className="block bg-gradient-to-r from-cyan-500 to-cyan-600 bg-clip-text text-transparent">
                  digital rewards
                </span>
              </h1>
              <p className="text-xl md:text-2xl mb-12 text-gray-600 max-w-3xl mx-auto">
                Upload receipts, earn RCPT tokens instantly, and track your spending habits on the Aptos blockchain
              </p>
              
              {/* Email Form */}
              <div className="max-w-md mx-auto mb-12">
                <div className="flex gap-4">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="flex-1 px-6 py-4 bg-white border-2 border-cyan-200 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                  <button
                    onClick={onEnterDashboard}
                    className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-semibold rounded-xl transition-all duration-300 shadow-lg shadow-cyan-500/25"
                  >
                    Start Earning
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Feature Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {/* Card 1 */}
            <div className="bg-white/80 border border-cyan-100 rounded-2xl p-6 backdrop-blur-sm shadow-lg shadow-cyan-500/5 hover:shadow-cyan-500/15 transition-all duration-300 hover:-translate-y-2">
              <div className="w-full h-32 bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl mb-4 flex items-center justify-center">
                <Receipt size={48} className="text-cyan-600" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-cyan-600 flex items-center justify-center rounded text-xs text-white font-bold">
                  001
                </div>
              </div>
              <div className="space-y-1 text-sm">
                <div className="text-gray-900 font-bold">Receipt Scanner</div>
                <div className="text-cyan-500">-------------------</div>
                <div className="text-gray-600">Status | <span className="text-green-500 font-medium">Active</span></div>
                <div className="text-gray-600">Method | Camera/Upload</div>
                <div className="text-gray-600">Blockchain | Aptos</div>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white/80 border border-cyan-100 rounded-2xl p-6 backdrop-blur-sm shadow-lg shadow-cyan-500/5 hover:shadow-cyan-500/15 transition-all duration-300 hover:-translate-y-2">
              <div className="w-full h-32 bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl mb-4 flex items-center justify-center">
                <CreditCard size={48} className="text-cyan-600" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-cyan-600 flex items-center justify-center rounded text-xs text-white font-bold">
                  002
                </div>
              </div>
              <div className="space-y-1 text-sm">
                <div className="text-gray-900 font-bold">Instant Rewards</div>
                <div className="text-cyan-500">-------------------</div>
                <div className="text-gray-600">Status | <span className="text-green-500 font-medium">Active</span></div>
                <div className="text-gray-600">Token | RCPT</div>
                <div className="text-gray-600">Blockchain | Aptos</div>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white/80 border border-cyan-100 rounded-2xl p-6 backdrop-blur-sm shadow-lg shadow-cyan-500/5 hover:shadow-cyan-500/15 transition-all duration-300 hover:-translate-y-2">
              <div className="w-full h-32 bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl mb-4 flex items-center justify-center">
                <TrendingUp size={48} className="text-cyan-600" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-cyan-600 flex items-center justify-center rounded text-xs text-white font-bold">
                  003
                </div>
              </div>
              <div className="space-y-1 text-sm">
                <div className="text-gray-900 font-bold">Smart Analytics</div>
                <div className="text-cyan-500">-------------------</div>
                <div className="text-gray-600">Status | <span className="text-green-500 font-medium">Active</span></div>
                <div className="text-gray-600">Features | AI Insights</div>
                <div className="text-gray-600">Blockchain | Aptos</div>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-white/80 border border-cyan-100 rounded-2xl p-6 backdrop-blur-sm shadow-lg shadow-cyan-500/5 hover:shadow-cyan-500/15 transition-all duration-300 hover:-translate-y-2">
              <div className="w-full h-32 bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl mb-4 flex items-center justify-center">
                <Wallet size={48} className="text-cyan-600" />
              </div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-cyan-600 flex items-center justify-center rounded text-xs text-white font-bold">
                  004
                </div>
              </div>
              <div className="space-y-1 text-sm">
                <div className="text-gray-900 font-bold">Wallet Integration</div>
                <div className="text-cyan-500">-------------------</div>
                <div className="text-gray-600">Status | <span className="text-green-500 font-medium">Active</span></div>
                <div className="text-gray-600">Support | Petra/Martian</div>
                <div className="text-gray-600">Blockchain | Aptos</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-gradient-to-br from-cyan-50 to-white">
        <div className="container mx-auto max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="text-sm text-cyan-600 mb-4 font-bold">&gt; how it works</div>
              <h2 className="text-4xl md:text-5xl font-bold mb-8">The future of receipt rewards</h2>
              <p className="text-xl text-gray-600 leading-relaxed">
                Transform your everyday purchases into digital rewards. Simply upload receipts, get verified by our smart contracts, 
                and earn RCPT tokens instantly on the Aptos blockchain.
              </p>
            </div>
            <div className="bg-white/60 rounded-3xl p-8 border border-cyan-100 shadow-lg shadow-cyan-500/10">
              <div className="w-full h-64 bg-gradient-to-br from-cyan-500/20 to-cyan-600/20 rounded-2xl flex items-center justify-center">
                <ShoppingBag size={80} className="text-cyan-600" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-6 bg-white">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <div className="text-sm text-cyan-600 mb-4 font-bold">&gt; platform statistics</div>
            <h2 className="text-4xl md:text-5xl font-bold mb-8">
              Trusted by thousands of users worldwide
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
            <div className="text-center">
              <div className="text-5xl md:text-6xl font-bold text-cyan-600 mb-4">{totalReceipts.toLocaleString()}+</div>
              <div className="text-gray-600 font-medium">Receipts Processed</div>
            </div>
            <div className="text-center">
              <div className="text-5xl md:text-6xl font-bold text-cyan-600 mb-4">{totalRewards.toLocaleString()}+</div>
              <div className="text-gray-600 font-medium">RCPT Tokens Distributed</div>
            </div>
            <div className="text-center">
              <div className="text-5xl md:text-6xl font-bold text-cyan-600 mb-4">350+</div>
              <div className="text-gray-600 font-medium">Active Users</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-br from-cyan-500 to-cyan-600">
        <div className="container mx-auto max-w-4xl text-center">
          <h2 className="text-4xl md:text-6xl font-bold mb-8 text-white">
            Ready to start earning from your receipts?
          </h2>
          <p className="text-xl text-cyan-100 mb-12 max-w-2xl mx-auto">
            Join the receipt rewards revolution and monetize your everyday purchases today.
          </p>
          <button
            onClick={onEnterDashboard}
            className="bg-white hover:bg-gray-100 text-cyan-600 px-12 py-4 text-xl font-bold rounded-xl transition-colors shadow-xl"
          >
            Start Earning Now
          </button>
        </div>
      </section>
    </div>
  )
}

function ConnectionPage() {
  const { connect } = useWallet()
  const router = useRouter()
  const divExpansionRef = useRef<HTMLDivElement>(null)
  const buttonExpansionRef = useRef<HTMLDivElement>(null)

  const handleConnect = async () => {
    try {
      await connect()
      // Direct navigation after successful connection
      router.push('/dashboard')
    } catch (error) {
      console.error('Failed to connect wallet:', error)
    }
  }

  // Animation for expansion on page load
  useGSAP(() => {
    const tl = gsap.timeline()

    tl.to(divExpansionRef.current, {
      height: "66.666667%", // flex-2/3
      opacity: 1,
      duration: 2,
      ease: "power3.out",
    })

    tl.to(buttonExpansionRef.current, {
      width: "20rem", // w-80
      padding: "1.5rem",
      opacity: 1,
      duration: 2.4,
      ease: "power3.out",
    }, "-=1.5")
  }, [])

  return (
    <section>
      <div className="flex flex-col gap-0.5 p-0.5 h-screen">
        {/* Welcome Section */}
        <div className="relative flex-1/3 bg-cyan-500 text-white rounded-4xl flex items-center justify-center">
          <span className="font-sans text-9xl flex items-center">
            <Receipt size={120} />
            Aptos Receipts
          </span>
          <div className="absolute top-0 right-0 p-5 border-b-2 border-l-2 border-white rounded-bl-md">
            <Sparkles size={32} />
          </div>
        </div>

        {/* Connection Section with Animation */}
        <div
          ref={divExpansionRef}
          className="flex gap-0.5 h-0 opacity-0 overflow-hidden"
        >
          <div className="flex-1 bg-cyan-500 text-white rounded-4xl flex flex-col items-center justify-center">
            <span className="text-6xl font-bold mb-4">Connect Wallet</span>
            <span className="text-6xl font-bold">Start Earning RCPT</span>
          </div>
          <div
            ref={buttonExpansionRef}
            className="w-0 bg-cyan-500 text-white rounded-4xl flex flex-col gap-2 p-0 opacity-0 justify-center overflow-hidden"
          >
            <button 
              onClick={handleConnect}
              className="cursor-pointer flex-1/3 bg-white border border-white hover:bg-cyan-50 hover:text-cyan-600 active:scale-99 duration-300 rounded-t-4xl rounded-b-lg whitespace-nowrap text-xl flex items-center justify-center gap-2 text-cyan-600"
            >
              Connect Petra
              <Wallet size={22} className="shrink-0" />
            </button>
            <button 
              onClick={() => router.push('/dashboard')}
              className="cursor-pointer flex-1/3 bg-white border border-white hover:bg-cyan-50 hover:text-cyan-600 active:scale-99 duration-300 rounded-lg whitespace-nowrap text-xl flex items-center justify-center gap-2 text-cyan-600"
            >
              View Demo
              <TrendingUp size={22} className="shrink-0" />
            </button>
            <button className="cursor-pointer flex-1/3 bg-white border border-white hover:bg-cyan-50 hover:text-cyan-600 active:scale-99 duration-300 rounded-b-4xl rounded-t-lg whitespace-nowrap text-xl flex items-center justify-center gap-2 text-cyan-600">
              Learn More
              <Globe size={22} className="shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const [isLoading, setIsLoading] = useState(true)
  const [showConnection, setShowConnection] = useState(false)
  
  // Show loading screen for 4 seconds, then show connection page
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
      setShowConnection(true)
    }, 4000)
    
    return () => clearTimeout(timer)
  }, [])

  if (isLoading) {
    return <LoadingScreen />
  }

  if (showConnection) {
    return <ConnectionPage />
  }

  return <ConnectionPage />
}