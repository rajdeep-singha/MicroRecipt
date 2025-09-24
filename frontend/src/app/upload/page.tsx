"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useWallet } from "@/lib/wallet-context";
import { useRouter } from 'next/navigation';
import { aptos, CONTRACT_FUNCTIONS, createReceiptHash } from '@/lib/aptos';
import { ocrService, type ReceiptData as OCRReceiptData, type OCRResult } from '@/lib/ocr';
import { Receipt, Camera, Upload, FileImage, X, ArrowLeft, Loader2, CheckCircle, Sparkles, ShoppingBag, Eye, Edit } from 'lucide-react';
import { ProcessingScreen } from '@/components/ProcessingScreen';

// Declare global Petra wallet interface
declare global {
  interface Window {
    aptos?: {
      signAndSubmitTransaction: (transaction: any) => Promise<any>;
      connect: () => Promise<any>;
      disconnect: () => Promise<void>;
      isConnected: () => Promise<boolean>;
    };
  }
}

interface ReceiptData {
  merchantName: string;
  amount: number;
  category: string;
  location: string;
  items?: string[];
  date?: string;
  ocrText?: string;
}

export default function UploadPage() {
  const { connected, account, signAndSubmitTransaction } = useWallet();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isUploading, setIsUploading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [receiptData, setReceiptData] = useState<ReceiptData>({
    merchantName: '',
    amount: 0,
    category: 'other',
    location: '',
    items: [],
    date: '',
    ocrText: ''
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [step, setStep] = useState<'upload' | 'processing' | 'review' | 'submit' | 'success'>('upload');
  const [processingStage, setProcessingStage] = useState<'uploading' | 'processing' | 'earning' | 'complete'>('uploading');
  const [transactionHash, setTransactionHash] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);

  useEffect(() => {
    if (!connected || !account || !account.accountAddress) {
      router.push('/');
      return;
    }
  }, [connected, account, router]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      setStream(mediaStream);
      setShowCamera(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setError('Unable to access camera. Please upload an image file instead.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      if (context) {
        context.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(imageData);
        stopCamera();
        
        // Convert canvas to blob and process with OCR
        canvas.toBlob(async (blob) => {
          if (blob) {
            const file = new File([blob], 'receipt.jpg', { type: 'image/jpeg' });
            setSelectedFile(file);
            await processReceiptWithOCR(file);
          }
        }, 'image/jpeg', 0.8);
      }
    }
  };

  const processReceiptWithOCR = async (file: File) => {
    try {
      setStep('processing');
      setProcessingStage('uploading');
      setError(''); // Clear any previous errors
      
      await new Promise(resolve => setTimeout(resolve, 1200));
      setProcessingStage('processing');
      
      // Process with OCR - pass user address for analytics
      const userAddress = account?.accountAddress?.toString();
      const ocrResult = await ocrService.processReceipt(file, userAddress);
      
      if (!ocrResult.success) {
        throw new Error(ocrResult.error || 'Failed to process receipt');
      }
      
      // Store OCR result for display
      setOcrResult(ocrResult);
      
      await new Promise(resolve => setTimeout(resolve, 1800));
      setProcessingStage('earning');
      
      // Generate receipt data
      const parsedData = ocrService.generateReceiptData(ocrResult);
      
      setReceiptData({
        merchantName: parsedData.merchant_name,
        amount: parsedData.amount,
        category: parsedData.category,
        location: parsedData.location,
        items: parsedData.items,
        date: parsedData.date,
        ocrText: ocrResult.text
      });
      
      await new Promise(resolve => setTimeout(resolve, 1200));
      setProcessingStage('complete');
      
      setTimeout(() => {
        setStep('review');
      }, 2000);
      
    } catch (error) {
      console.error('OCR processing error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to process receipt';
      setError(`OCR Processing Failed: ${errorMessage}`);
      setStep('upload');
      
      // Show error for longer time
      setTimeout(() => {
        setError('');
      }, 8000);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
      
      if (!validTypes.includes(file.type)) {
        setError('Please upload a valid image (JPG, PNG, WebP) or PDF file.');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setError('File too large. Please upload a file smaller than 10MB.');
        return;
      }

      setSelectedFile(file);
      setError(''); // Clear any previous errors
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setCapturedImage(e.target?.result as string);
        // Process with OCR
        processReceiptWithOCR(file);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitReceipt = async () => {
    if (!account || !signAndSubmitTransaction) return;

    try {
      setIsUploading(true);
      setError('');
      setStep('submit');

      // Enhanced registration check with better error handling
      let userIsRegistered = false;
      let registrationAttempts = 0;
      const maxRegistrationAttempts = 3;

      while (!userIsRegistered && registrationAttempts < maxRegistrationAttempts) {
        try {
          // Try to get user profile to check if registered
          const profileResult = await aptos.view({
            payload: {
              function: CONTRACT_FUNCTIONS.GET_USER_PROFILE as `${string}::${string}::${string}`,
              functionArguments: [account.accountAddress.toString()],
            }
          });

          // If we get here without error, user is registered
          if (profileResult && Array.isArray(profileResult) && profileResult.length >= 5) {
            // Check if user has a valid registration timestamp (index 4)
            const registrationTimestamp = profileResult[4];
            if (registrationTimestamp && registrationTimestamp !== "0" && registrationTimestamp !== 0) {
              userIsRegistered = true;
              console.log('✅ User is already registered with timestamp:', registrationTimestamp);
            } else {
              throw new Error('User profile exists but no valid registration timestamp');
            }
          } else {
            throw new Error('Invalid profile data returned');
          }

        } catch (profileError) {
          registrationAttempts++;
          console.log(`❌ User not registered (attempt ${registrationAttempts}), registering...`);
          
          try {
            // Register the user - Direct Petra call to fix blank prompt
            if (!window.aptos) {
              throw new Error('Petra wallet not found');
            }

            const registerTransaction = {
              type: "entry_function_payload",
              function: CONTRACT_FUNCTIONS.REGISTER_USER as `${string}::${string}::${string}`,
              arguments: [],
              type_arguments: [],
            };
            
            console.log('🔄 Submitting registration transaction directly to Petra...');
            console.log('Registration payload:', registerTransaction);
            const registerResponse = await window.aptos.signAndSubmitTransaction(registerTransaction);
            console.log('📤 Registration transaction submitted:', (registerResponse as {hash: string}).hash);
            
            // Wait for registration transaction to complete
            await aptos.waitForTransaction({ 
              transactionHash: (registerResponse as {hash: string}).hash,
              options: {
                timeoutSecs: 30,
                checkSuccess: true
              }
            });
            
            console.log('✅ Registration transaction confirmed');
            
            // Wait a moment for blockchain state to update
            await new Promise(resolve => setTimeout(resolve, 2000));
            
          } catch (registerError) {
            console.error(`❌ Registration attempt ${registrationAttempts} failed:`, registerError);
            
            if (registrationAttempts >= maxRegistrationAttempts) {
              throw new Error(`Failed to register user after ${maxRegistrationAttempts} attempts: ${registerError instanceof Error ? registerError.message : 'Unknown error'}`);
            }
            
            // Wait before retry
            await new Promise(resolve => setTimeout(resolve, 1000 * registrationAttempts));
          }
        }
      }

      if (!userIsRegistered) {
        throw new Error('Unable to verify user registration. Please try again.');
      }

      // Check if user has enough APT for gas fees
      try {
        console.log('💰 Checking account balance for gas fees...');
        const balance = await aptos.getAccountAPTAmount({
          accountAddress: account.accountAddress.toString()
        });
        
        console.log('Account APT balance:', balance);
        
        if (balance < 1000) { // Less than 0.00001 APT
          alert(
            'Insufficient APT for Gas Fees\n\n' +
            'You need some APT to pay for transaction fees.\n' +
            'For Aptos Devnet, you can get free APT from:\n' +
            'https://aptoslabs.com/testnet-faucet\n\n' +
            'Please get some APT and try again.'
          );
          throw new Error('Insufficient APT balance for transaction fees');
        }
      } catch (balanceError) {
        console.warn('Could not check APT balance:', balanceError);
        // Continue anyway - might be a network issue
      }

      // Final verification: Double-check user is registered before submitting receipt
      try {
        console.log('🔍 Final verification: Checking user registration before submitting receipt...');
        const finalCheck = await aptos.view({
          payload: {
            function: CONTRACT_FUNCTIONS.GET_USER_PROFILE as `${string}::${string}::${string}`,
            functionArguments: [account.accountAddress.toString()],
          }
        });
        
        if (!finalCheck || !Array.isArray(finalCheck) || finalCheck.length < 5) {
          throw new Error('User registration verification failed - invalid profile data');
        }
        
        // Check if user has a valid registration timestamp (index 4)
        const registrationTimestamp = finalCheck[4];
        if (!registrationTimestamp || registrationTimestamp === "0" || registrationTimestamp === 0) {
          throw new Error('User registration verification failed - no registration timestamp');
        }
        
        console.log('✅ Final verification passed - user is registered');
      } catch (verificationError) {
        console.error('❌ Final verification failed:', verificationError);
        throw new Error('User registration could not be verified. Please refresh the page and try again.');
      }

      // Convert amount to cents
      const amountInCents = Math.round(receiptData.amount * 100);
      
      // Create receipt hash
      const timestamp = Date.now();
      const dataHash = createReceiptHash(receiptData.merchantName, amountInCents, timestamp);
      
      console.log('📝 Preparing receipt transaction...');
      console.log('Transaction data:', {
        merchantName: receiptData.merchantName,
        amountInCents: amountInCents.toString(),
        category: receiptData.category,
        location: receiptData.location,
        dataHashLength: Array.from(dataHash).length
      });

      // Direct Petra wallet integration to fix blank prompt issue
      if (!window.aptos) {
        throw new Error('Petra wallet not found. Please install Petra wallet extension.');
      }

      console.log('🔄 Submitting receipt transaction directly to Petra...');
      
      // Use the exact format Petra expects
      const transaction = {
        type: "entry_function_payload",
        function: CONTRACT_FUNCTIONS.SUBMIT_RECEIPT,
        arguments: [
          receiptData.merchantName,
          amountInCents.toString(),
          receiptData.category,
          receiptData.location,
          Array.from(dataHash)
        ],
        type_arguments: [],
      };

      console.log('Transaction payload for Petra:', transaction);

      // Call Petra directly to avoid wallet context issues
      const response = await window.aptos.signAndSubmitTransaction(transaction).catch((txError: any) => {
        console.error('❌ Transaction submission failed:', txError);
        
        // Handle specific errors
        if (txError.message?.includes('timeout')) {
          throw new Error('Petra wallet did not respond. Please check if Petra is unlocked and try again.');
        } else if (txError.message?.includes('User rejected') || txError.message?.includes('rejected')) {
          throw new Error('Transaction was cancelled by user');
        } else if (txError.message?.includes('insufficient')) {
          throw new Error('Insufficient funds to pay for transaction fees. Please get some APT from the faucet.');
        } else if (txError.message?.includes('simulation') || txError.message?.includes('failed to simulate')) {
          throw new Error('Transaction simulation failed. Make sure you are registered and try again.');
        } else if (txError.message?.includes('gas')) {
          throw new Error('Gas estimation failed. Please check your account and try again.');
        } else if (txError.message?.includes('not found') || txError.message?.includes('does not exist')) {
          throw new Error('Account not found. Please make sure your wallet is connected properly.');
        }
        
        throw new Error(`Transaction failed: ${txError.message || 'Unknown error'}. Please try again or contact support.`);
      });
      setTransactionHash((response as {hash: string}).hash);

      // Wait for transaction to be processed
      await aptos.waitForTransaction({ transactionHash: (response as {hash: string}).hash });
      
      setStep('success');
      
    } catch (error) {
      console.error('Submit receipt error:', error);
      setError('Failed to submit receipt. Please try again.');
      setStep('review');
    } finally {
      setIsUploading(false);
    }
  };

  const categories = [
    { value: 'grocery', label: 'Grocery' },
    { value: 'restaurant', label: 'Restaurant' },
    { value: 'gas', label: 'Gas' },
    { value: 'retail', label: 'Retail' },
    { value: 'shopping', label: 'Shopping' },
    { value: 'entertainment', label: 'Entertainment' },
    { value: 'transportation', label: 'Transportation' },
    { value: 'healthcare', label: 'Healthcare' },
    { value: 'utilities', label: 'Utilities' },
    { value: 'other', label: 'Other' }
  ];

  if (!connected || !account) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (step === 'processing') {
    return <ProcessingScreen stage={processingStage} />;
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl shadow-xl p-8 border border-cyan-100 shadow-cyan-500/10 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
            <CheckCircle className="text-white" size={36} />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Receipt Submitted! 🎉</h2>
          <p className="text-gray-600 mb-8 text-lg">Your receipt has been processed and RCPT tokens have been added to your balance.</p>
          
          <div className="bg-gradient-to-r from-cyan-50 to-cyan-100 border border-cyan-200 rounded-xl p-6 mb-8">
            <div className="text-sm text-cyan-700">
              <div className="font-bold mb-2 flex items-center gap-2 justify-center">
                <Sparkles size={16} />
                Transaction Hash:
              </div>
              <div className="font-mono text-xs break-all bg-white/50 rounded-lg p-2">{transactionHash}</div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => router.push('/upload')}
              className="flex-1 px-6 py-3 border border-cyan-300 text-cyan-600 rounded-xl hover:bg-cyan-50 transition-colors font-semibold"
            >
              Upload Another
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-colors shadow-lg shadow-cyan-500/25 font-semibold"
            >
              View Dashboard
            </button>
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
            <button
              onClick={() => step === 'upload' ? router.push('/dashboard') : setStep('upload')}
              className="p-2 hover:bg-cyan-50 rounded-xl transition-colors border border-cyan-200"
            >
              <ArrowLeft size={20} className="text-cyan-600" />
            </button>
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/25">
              <Upload className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Upload Receipt
              </h1>
              <p className="text-xs text-cyan-600 font-medium">Earn RCPT Tokens</p>
            </div>
          </div>
        </div>
      </header>

      <main className="relative max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {step === 'upload' && (
          <div className="bg-white rounded-3xl shadow-xl p-8 border border-cyan-100 shadow-cyan-500/10">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
                <ShoppingBag className="text-white" size={36} />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-3">Upload Your Receipt</h2>
              <p className="text-gray-600 text-lg">Take a photo or upload an image of your receipt to earn RCPT tokens instantly</p>
            </div>

            {/* Camera View */}
            {showCamera && (
              <div className="mb-6">
                <div className="relative">
                  <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg" />
                  <canvas ref={canvasRef} className="hidden" />
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4">
                    <button
                      onClick={capturePhoto}
                      className="w-16 h-16 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
                    >
                      <Camera size={24} className="text-gray-700" />
                    </button>
                    <button
                      onClick={stopCamera}
                      className="w-12 h-12 bg-red-500 rounded-full shadow-lg flex items-center justify-center hover:bg-red-600 transition-colors"
                    >
                      <X size={20} className="text-white" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Upload Options */}
            {!showCamera && (
              <div className="grid md:grid-cols-2 gap-6">
                <button
                  onClick={startCamera}
                  className="group flex flex-col items-center justify-center p-8 border-2 border-dashed border-cyan-300 rounded-2xl hover:border-cyan-500 hover:bg-cyan-50 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-cyan-500/25 group-hover:scale-110 transition-transform duration-300">
                    <Camera className="text-white" size={32} />
                  </div>
                  <div className="text-xl font-bold text-gray-900 mb-2">Take Photo</div>
                  <div className="text-sm text-cyan-600 font-medium">Use your camera to capture receipt</div>
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="group flex flex-col items-center justify-center p-8 border-2 border-dashed border-cyan-300 rounded-2xl hover:border-cyan-500 hover:bg-cyan-50 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-cyan-500/25 group-hover:scale-110 transition-transform duration-300">
                    <FileImage className="text-white" size={32} />
                  </div>
                  <div className="text-xl font-bold text-gray-900 mb-2">Upload File</div>
                  <div className="text-sm text-cyan-600 font-medium">Choose an image or PDF from your device</div>
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleFileUpload}
              className="hidden"
            />

            {/* Error display for upload section */}
            {error && step === 'upload' && (
              <div className="mt-6 p-4 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <X className="text-white" size={14} />
                  </div>
                  <div>
                    <p className="text-red-600 text-sm font-medium mb-1">{error}</p>
                    <p className="text-red-500 text-xs">Please try uploading a different file or check the requirements above.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'review' && capturedImage && (
          <div className="bg-white rounded-3xl shadow-xl p-8 border border-cyan-100 shadow-cyan-500/10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-lg flex items-center justify-center">
                <Receipt className="text-white" size={18} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Review Receipt Details</h2>
            </div>
            
            {/* Receipt Image */}
            <div className="mb-8">
              <img src={capturedImage} alt="Receipt" className="w-full max-h-64 object-contain rounded-xl border border-cyan-100 shadow-lg shadow-cyan-500/10" />
            </div>

            {/* OCR Status */}
            {ocrResult && (
              <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-cyan-50 border border-green-200 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">✓</span>
                  </div>
                  <h3 className="font-semibold text-gray-900">Receipt Processed Successfully</h3>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  Our AI has automatically extracted information from your receipt. Please review and edit if needed.
                </p>
                {ocrResult.items && ocrResult.items.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Detected Items:</h4>
                    <div className="flex flex-wrap gap-2">
                      {ocrResult.items.slice(0, 5).map((item, index) => (
                        <span key={index} className="text-xs bg-white text-gray-600 px-2 py-1 rounded-lg border border-gray-200">
                          {item}
                        </span>
                      ))}
                      {ocrResult.items.length > 5 && (
                        <span className="text-xs text-gray-500 px-2 py-1">
                          +{ocrResult.items.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Receipt Details Form */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  Merchant Name
                  {ocrResult?.merchant && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                      ✓ Auto-detected
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={receiptData.merchantName}
                  onChange={(e) => setReceiptData({...receiptData, merchantName: e.target.value})}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors ${
                    ocrResult?.merchant ? 'border-green-200 bg-green-50/50' : 'border-cyan-200'
                  }`}
                  placeholder="e.g., Starbucks, Target, Shell"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  Amount ($)
                  {ocrResult?.amount && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                      ✓ Auto-detected
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={receiptData.amount || ''}
                  onChange={(e) => setReceiptData({...receiptData, amount: parseFloat(e.target.value) || 0})}
                  className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors ${
                    ocrResult?.amount ? 'border-green-200 bg-green-50/50' : 'border-cyan-200'
                  }`}
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Category</label>
                <select
                  value={receiptData.category}
                  onChange={(e) => setReceiptData({...receiptData, category: e.target.value})}
                  className="w-full px-4 py-3 border border-cyan-200 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                >
                  {categories.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Location</label>
                <input
                  type="text"
                  value={receiptData.location}
                  onChange={(e) => setReceiptData({...receiptData, location: e.target.value})}
                  className="w-full px-4 py-3 border border-cyan-200 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                  placeholder="e.g., Downtown Mall, Main Street"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="mt-6 p-4 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <X className="text-white" size={14} />
                  </div>
                  <div>
                    <p className="text-red-600 text-sm font-medium mb-1">{error}</p>
                    <p className="text-red-500 text-xs">Please try uploading a different image or check the file format.</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => {setStep('upload'); setCapturedImage(null);}}
                className="flex-1 px-6 py-3 border border-cyan-300 text-cyan-600 rounded-xl hover:bg-cyan-50 transition-colors font-semibold"
              >
                Back
              </button>
              <button
                onClick={handleSubmitReceipt}
                disabled={!receiptData.merchantName || !receiptData.amount || !receiptData.location || isUploading}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-cyan-500/25 font-semibold"
              >
                Submit & Earn RCPT
              </button>
            </div>
          </div>
        )}

        {step === 'submit' && (
          <div className="bg-white rounded-3xl shadow-xl p-8 border border-cyan-100 shadow-cyan-500/10 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/25">
              <Loader2 className="text-white animate-spin" size={36} />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Processing Receipt...</h2>
            <p className="text-gray-600 text-lg">Your receipt is being submitted to the blockchain. Please wait...</p>
          </div>
        )}
      </main>
    </div>
  );
}