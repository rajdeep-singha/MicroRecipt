'use client'

import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Receipt, Sparkles, Coins, CheckCircle, HardDrive, Cpu, Database } from 'lucide-react'

interface ProcessingScreenProps {
  stage: 'uploading' | 'processing' | 'earning' | 'complete'
  onComplete?: () => void
}

export function ProcessingScreen({ stage, onComplete }: ProcessingScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLHeadingElement>(null)
  const loadingRef = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (containerRef.current && textRef.current && loadingRef.current) {
      gsap.set([textRef.current, loadingRef.current], { opacity: 0, y: 50 })
      
      const tl = gsap.timeline()
      tl.to(textRef.current, { opacity: 1, y: 0, duration: 1, ease: "power2.out" })
      tl.to(loadingRef.current, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, "-=0.3")
      
      // Animated mining dots
      gsap.to(".mining-dot", {
        scale: 1.5,
        opacity: 0.3,
        duration: 1,
        stagger: 0.2,
        repeat: -1,
        yoyo: true,
        ease: "power2.inOut"
      })

      // Rotating pickaxe animation (exact match from reference)
      gsap.to(".mining-pickaxe", {
        rotation: 15,
        duration: 0.8,
        repeat: -1,
        yoyo: true,
        ease: "power2.inOut"
      })
    }
  }, [])

  const getStageContent = () => {
    switch (stage) {
      case 'uploading':
        return {
          icon: <Receipt size={80} className="mx-auto text-cyan-400" />,
          title: "Receipt Processing",
          subtitle: "Your receipt is being uploaded to the blockchain...",
          description: "Establishing secure connection..."
        }
      case 'processing':
        return {
          icon: <Cpu size={80} className="mx-auto text-cyan-400" />,
          title: "Processing in Progress",
          subtitle: "OCR algorithms are extracting receipt information...",
          description: "Analyzing receipt data..."
        }
      case 'earning':
        return {
          icon: <Sparkles size={80} className="mx-auto text-cyan-400" />,
          title: "Generating RCPT Tokens",
          subtitle: "Processing rewards based on receipt validation...",
          description: "Calculating token rewards..."
        }
      case 'complete':
        return {
          icon: <CheckCircle size={80} className="mx-auto text-cyan-400" />,
          title: "Processing Complete!",
          subtitle: "RCPT tokens have been successfully generated",
          description: "Receipt processing completed successfully"
        }
    }
  }

  const content = getStageContent()

  return (
    <section className="bg-gradient-to-br from-cyan-950 via-slate-900 to-cyan-900 min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0iIzMzMyIgZmlsbC1vcGFjaXR5PSIwLjEiLz4KPC9zdmc+')] opacity-20"></div>
      
      <div ref={containerRef} className="text-center">
        <div className="mb-8 mining-pickaxe">
          {content.icon}
        </div>
        
        <h1 ref={textRef} className="font-sans text-6xl text-white mb-4">
          {content.title}
        </h1>
        
        <div ref={loadingRef} className="space-y-4">
          <p className="text-xl text-cyan-200">{content.subtitle}</p>
          
          {stage !== 'complete' && (
            <>
              <div className="flex justify-center space-x-3 my-8">
                <div className="mining-dot w-4 h-4 bg-cyan-400 rounded-full"></div>
                <div className="mining-dot w-4 h-4 bg-cyan-400 rounded-full"></div>
                <div className="mining-dot w-4 h-4 bg-cyan-400 rounded-full"></div>
              </div>
              
              <p className="text-cyan-300">{content.description}</p>
              <p className="text-sm text-cyan-400">This may take a few moments</p>
            </>
          )}

          {stage === 'complete' && onComplete && (
            <div className="mt-8">
              <button
                onClick={onComplete}
                className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-cyan-500/25"
              >
                Continue to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}