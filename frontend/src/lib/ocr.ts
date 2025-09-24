export interface OCRResult {
  success: boolean;
  text: string;
  merchant?: string;
  amount?: number;
  date?: string;
  items?: string[];
  error?: string;
  processing_time?: number;
  confidence_score?: number;
}

export interface ReceiptData {
  merchant_name: string;
  amount: number;
  date: string;
  items: string[];
  category: string;
  location: string;
}

import { analyticsService } from './analytics';

export class OCRService {
  private ocrApiKey: string;
  
  constructor() {
    // Use environment variable or fallback to working demo key
    this.ocrApiKey = process.env.NEXT_PUBLIC_OCR_API_KEY || 'K87946018888957';
  }

  async processReceipt(file: File, userAddress?: string): Promise<OCRResult> {
    const startTime = Date.now();
    
    try {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        throw new Error('Unsupported file type. Please upload an image (JPG, PNG, WebP) or PDF file.');
      }

      // Check file size (10MB limit for safety)
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('File too large. Please upload a file smaller than 10MB.');
      }

      let base64: string;
      let isOverlayRequired = 'false';
      
      if (file.type === 'application/pdf') {
        // For PDF files, use direct upload
        base64 = await this.fileToBase64Direct(file);
        isOverlayRequired = 'true'; // Better for PDFs
      } else {
        // For images, compress if needed
        base64 = await this.fileToBase64(file);
      }
      
      // OCR.space approach: Simple and reliable
      let ocrText = '';

      // Use OCR.space for text extraction - throw error if it fails
      ocrText = await this.performOCR(base64, file.type, isOverlayRequired);
      console.log('✅ OCR.space extraction successful:', ocrText.substring(0, 100) + '...');

      // Parse receipt data using traditional OCR.space text parsing
      const parsedData = this.parseReceiptText(ocrText);
      console.log('📝 Using OCR.space text parsing');
      const processingTime = Date.now() - startTime;
      
      // Calculate confidence score based on OCR.space data
      const confidenceScore = this.calculateConfidenceScore(parsedData, ocrText);
      
      // Generate receipt data for categorization
      const receiptData = this.generateReceiptData({
        success: true,
        text: ocrText,
        merchant: parsedData.merchant,
        amount: parsedData.amount,
        date: parsedData.date,
        items: parsedData.items,
        processing_time: processingTime,
        confidence_score: confidenceScore
      });
      
      // Save analytics data if user address is provided
      if (userAddress) {
        try {
          analyticsService.saveOCRData({
            raw_text: ocrText,
            merchant_detected: receiptData.merchant_name,
            amount_detected: receiptData.amount,
            currency_detected: this.detectCurrencyFromText(ocrText),
            location_detected: receiptData.location,
            category_detected: receiptData.category,
            items_detected: receiptData.items,
            confidence_score: confidenceScore,
            processing_time: processingTime,
            file_type: file.type,
            file_size: file.size,
            user_address: userAddress,
          });
        } catch (analyticsError) {
          console.warn('Failed to save analytics data:', analyticsError);
          // Don't fail the OCR process if analytics saving fails
        }
      }
      
      return {
        success: true,
        text: ocrText,
        merchant: parsedData.merchant,
        amount: parsedData.amount,
        date: parsedData.date,
        items: parsedData.items,
        processing_time: processingTime,
        confidence_score: confidenceScore
      };
    } catch (error) {
      console.error('OCR processing error:', error);
      return {
        success: false,
        text: '',
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        processing_time: Date.now() - startTime,
        confidence_score: 0
      };
    }
  }

  private async fileToBase64Direct(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data:application/pdf;base64, or data:image/...;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  }

  private async fileToBase64(file: File): Promise<string> {
    // Compress image if it's too large (OCR.space limit is 1MB)
    const compressedFile = await this.compressImage(file);
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(compressedFile);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data:image/jpeg;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  }

  private async compressImage(file: File): Promise<File> {
    const maxSizeKB = 500; // Reduce size for faster processing
    
    // If file is already small enough, return as is
    if (file.size <= maxSizeKB * 1024) {
      return file;
    }

    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions to reduce file size
        const maxWidth = 1200; // Increased for better OCR quality
        const maxHeight = 1600; // Increased for better OCR quality
        let { width, height } = img;
        
        // Scale down more intelligently for OCR
        const scale = Math.min(maxWidth / width, maxHeight / height, 1);
        width *= scale;
        height *= scale;
        
        canvas.width = width;
        canvas.height = height;
        
        // Enhanced image preprocessing for better OCR
        ctx.imageSmoothingEnabled = false; // Preserve sharp edges for text
        
        // Apply contrast and brightness enhancement
        ctx.filter = 'contrast(120%) brightness(110%)';
        ctx.drawImage(img, 0, 0, width, height);
        
        // Reset filter for subsequent operations
        ctx.filter = 'none';
        
        // Apply sharpening filter for text clarity
        const imageData = ctx.getImageData(0, 0, width, height);
        const sharpened = this.sharpenImage(imageData);
        ctx.putImageData(sharpened, 0, 0);
        
        // Try different quality levels until we get under size limit
        const tryCompress = (quality: number) => {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                if (blob.size <= maxSizeKB * 1024 || quality <= 0.4) {
                  const compressedFile = new File([blob], file.name, {
                    type: 'image/jpeg',
                    lastModified: Date.now(),
                  });
                  resolve(compressedFile);
                } else {
                  // Try lower quality
                  tryCompress(quality - 0.05);
                }
              } else {
                resolve(file); // Fallback to original
              }
            },
            'image/jpeg',
            quality
          );
        };
        
        tryCompress(0.7); // Start with lower quality for speed
      };
      
      img.onerror = () => resolve(file); // Fallback on error
      img.src = URL.createObjectURL(file);
    });
  }

  // Image sharpening filter for better OCR
  private sharpenImage(imageData: ImageData): ImageData {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    const result = new ImageData(width, height);
    
    // Sharpening kernel
    const kernel = [
      0, -1, 0,
      -1, 5, -1,
      0, -1, 0
    ];
    
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        for (let c = 0; c < 3; c++) { // RGB channels
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const pixel = ((y + ky) * width + (x + kx)) * 4 + c;
              const kernelIndex = (ky + 1) * 3 + (kx + 1);
              sum += data[pixel] * kernel[kernelIndex];
            }
          }
          const resultPixel = (y * width + x) * 4 + c;
          result.data[resultPixel] = Math.max(0, Math.min(255, sum));
        }
        // Alpha channel
        const alphaIndex = (y * width + x) * 4 + 3;
        result.data[alphaIndex] = data[alphaIndex];
      }
    }
    
    return result;
  }

  private async performOCR(base64Data: string, fileType: string, isOverlayRequired: string): Promise<string> {
    const maxRetries = 5; // Increased retries for better robustness
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔍 OCR attempt ${attempt}/${maxRetries}`);
        
        const formData = new FormData();
        formData.append('apikey', this.ocrApiKey);
        
        // Set the correct data URL prefix based on file type
        let dataUrl: string;
        if (fileType === 'application/pdf') {
          dataUrl = `data:application/pdf;base64,${base64Data}`;
        } else if (fileType === 'image/png') {
          dataUrl = `data:image/png;base64,${base64Data}`;
        } else if (fileType === 'image/webp') {
          dataUrl = `data:image/webp;base64,${base64Data}`;
        } else {
          // Default to jpeg for other image types
          dataUrl = `data:image/jpeg;base64,${base64Data}`;
        }
        
        formData.append('base64Image', dataUrl);
        formData.append('language', 'eng');
        formData.append('isOverlayRequired', isOverlayRequired);
        formData.append('detectOrientation', 'true');
        formData.append('scale', 'true');
        
        // Use different OCR engines for different attempts
        const ocrEngine = attempt <= 2 ? '2' : '1'; // Try Engine 2 first, then Engine 1
        formData.append('OCREngine', ocrEngine);
        
        // Enhanced OCR settings for better accuracy
        formData.append('isTable', 'true'); // Better for structured data
        formData.append('issearchablepdfhidetextlayer', 'true'); // Correct parameter name
        
        // Add PDF-specific settings
        if (fileType === 'application/pdf') {
          formData.append('filetype', 'PDF');
        }

        const response = await fetch('https://api.ocr.space/parse/image', {
          method: 'POST',
          body: formData,
          headers: {
            // Don't set Content-Type, let browser set it for FormData
          }
        });

        if (!response.ok) {
          if (response.status === 429) {
            // Rate limited, wait and retry
            await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
            continue;
          }
          throw new Error(`OCR API error: ${response.status} - ${response.statusText}`);
        }

        const result = await response.json();
        console.log('OCR.space API response:', JSON.stringify(result, null, 2));
        
        if (result.IsErroredOnProcessing) {
          const errorMessage = Array.isArray(result.ErrorMessage) 
            ? result.ErrorMessage.join(', ') 
            : result.ErrorMessage || result.ErrorDetails || 'Unknown OCR error';
          throw new Error(`OCR Error: ${errorMessage}`);
        }

        if (result.ParsedResults?.[0]?.ParsedText) {
          const text = result.ParsedResults[0].ParsedText.trim();
          if (text.length > 0) {
            return text;
          } else {
            throw new Error('No text found in the image. Please ensure the image contains readable text.');
          }
        } else {
          throw new Error('No text content was extracted from the file.');
        }

      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        console.log(`OCR attempt ${attempt} failed:`, lastError.message);
        
        if (attempt === maxRetries) {
          break;
        }
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }

    throw lastError || new Error('OCR processing failed after multiple attempts');
  }

  private parseReceiptText(text: string): {
    merchant?: string;
    amount?: number;
    date?: string;
    items?: string[];
  } {
    // Preprocess text for better parsing
    const cleanedText = this.preprocessText(text);
    const lines = cleanedText.split('\n').filter(line => line.trim());
    
    // Extract merchant (usually first few lines)
    const merchant = this.extractMerchant(lines);
    
    // Extract total amount
    const amount = this.extractAmount(cleanedText);
    
    // Extract date
    const date = this.extractDate(cleanedText);
    
    // Extract items
    const items = this.extractItems(lines);

    return { merchant, amount, date, items };
  }

  private preprocessText(text: string): string {
    return text
      // Normalize common OCR mistakes
      .replace(/[|]/g, 'I')                    // Pipe to I
      .replace(/[0O]/g, match => match === '0' && /[A-Za-z]/.test(text.charAt(text.indexOf(match) + 1)) ? 'O' : match)
      .replace(/[Il1]/g, match => /\d/.test(text.charAt(text.indexOf(match) + 1)) ? '1' : match)
      
      // Fix common currency symbol issues
      .replace(/\bRS\b/gi, '₹')                // RS to ₹
      .replace(/\bRUPEES?\b/gi, '₹')          // RUPEES to ₹
      .replace(/\bDOLLARS?\b/gi, '$')         // DOLLARS to $
      .replace(/\bEUROS?\b/gi, '€')           // EUROS to €
      .replace(/\bPOUNDS?\b/gi, '£')          // POUNDS to £
      
      // Normalize spacing around currency and numbers
      .replace(/([₹$€£])\s+(\d)/g, '$1$2')    // Remove space between currency and number
      .replace(/(\d)\s+([₹$€£])/g, '$1$2')    // Remove space between number and currency
      
      // Fix common total line issues
      .replace(/T0TAL/gi, 'TOTAL')             // Common OCR mistake
      .replace(/T0T4L/gi, 'TOTAL')             // Another variant
      .replace(/TOT4L/gi, 'TOTAL')             // Another variant
      .replace(/TCTAL/gi, 'TOTAL')             // C instead of O
      .replace(/TGTAL/gi, 'TOTAL')             // G instead of O
      .replace(/SUBTCTAL/gi, 'SUBTOTAL')       // Common subtotal mistake
      .replace(/SUB-TOTAL/gi, 'SUBTOTAL')      // Hyphenated version
      
      // Fix common merchant name issues
      .replace(/WAL-MART/gi, 'WALMART')        // Hyphenated versions
      .replace(/MC-DONALDS/gi, 'MCDONALDS')    
      .replace(/STAR-BUCKS/gi, 'STARBUCKS')
      
      // Fix common location issues
      .replace(/ST\./gi, 'STREET')             // Abbreviations
      .replace(/AVE\./gi, 'AVENUE')
      .replace(/RD\./gi, 'ROAD')
      .replace(/BLVD\./gi, 'BOULEVARD')
      
      // Normalize line endings and extra spaces
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\s+/g, ' ')                    // Multiple spaces to single space
      .trim();
  }

  private extractMerchant(lines: string[]): string | undefined {
    // Enhanced merchant detection patterns with better scoring
    const merchantPatterns = [
      // High confidence patterns
      { pattern: /^([A-Z][A-Z\s&.'-]{2,40})\s*$/, score: 10 },
      { pattern: /^([A-Z][a-z\s&.'-]{3,40})$/, score: 9 },
      
      // Business type patterns
      { pattern: /^(.*(?:STORE|SHOP|MARKET|RESTAURANT|CAFE|MALL|CENTER|OUTLET|PLAZA|PHARMACY|CLINIC|HOTEL|STATION).*)$/i, score: 8 },
      
      // Brand patterns (expanded)
      { pattern: /^(.*(?:WALMART|TARGET|STARBUCKS|MCDONALDS|SUBWAY|KFC|PIZZA|BURGER|DOMINOS|AMAZON|APPLE|MICROSOFT|GOOGLE|NETFLIX).*)$/i, score: 8 },
      
      // Indian brands
      { pattern: /^(.*(?:RELIANCE|TATA|AIRTEL|JIO|FLIPKART|MYNTRA|ZOMATO|SWIGGY|PAYTM|BIGBASKET|GROFERS|DMART|BIG BAZAAR).*)$/i, score: 8 },
      
      // UK brands
      { pattern: /^(.*(?:TESCO|SAINSBURY|ASDA|MORRISONS|MARKS|SPENCER|JOHN LEWIS|ARGOS|BOOTS|WAITROSE).*)$/i, score: 8 },
      
      // Generic company patterns
      { pattern: /^([A-Z][\w\s&.'-]{2,40})\s*$/i, score: 5 },
      { pattern: /^([\w\s&.'-]{3,40})\s*$/i, score: 3 }
    ];

    const candidates: Array<{ name: string; score: number; line: number }> = [];

    // Look for merchant name in first 10 lines (expanded search)
    for (let i = 0; i < Math.min(10, lines.length); i++) {
      const line = lines[i].trim();
      
      // Skip obvious non-merchant lines
      if (this.isNonMerchantLine(line)) {
        continue;
      }

      // Try merchant patterns
      for (const { pattern, score } of merchantPatterns) {
        const match = line.match(pattern);
        if (match && match[1]) {
          const cleanName = this.cleanMerchantName(match[1]);
          if (cleanName.length >= 2 && cleanName.length <= 50) {
            // Bonus points for being in first few lines
            const lineBonus = Math.max(0, 5 - i);
            candidates.push({ 
              name: cleanName, 
              score: score + lineBonus, 
              line: i 
            });
          }
        }
      }
    }

    if (candidates.length > 0) {
      // Sort by score (highest first)
      candidates.sort((a, b) => b.score - a.score);
      return candidates[0].name;
    }
    
    return 'Local Store';
  }

  private isNonMerchantLine(line: string): boolean {
    return line.length < 2 || 
           line.length > 60 ||
           line.toLowerCase().includes('receipt') ||
           line.toLowerCase().includes('invoice') ||
           line.toLowerCase().includes('welcome') ||
           line.toLowerCase().includes('thank you') ||
           line.toLowerCase().includes('customer') ||
           line.toLowerCase().includes('visit us') ||
           line.toLowerCase().includes('www.') ||
           line.toLowerCase().includes('.com') ||
           line.match(/^\d+\/\d+\/\d+/) ||
           line.match(/^\d{1,2}:\d{2}/) ||
           line.match(/^\d{3,}-\d{3,}-\d{4}/) ||
           line.includes('@') ||
           line.match(/^\d+\s+[\w\s]+(street|st|avenue|ave|road|rd|lane|ln|blvd|drive|dr|way)/i) ||
           line.match(/^(total|subtotal|tax|amount|balance|change)/i) ||
           line.match(/^[\d\s\$₹€£.,:-]+$/) ||
           line.match(/^[*\-=_+]{3,}$/);
  }

  private cleanMerchantName(name: string): string {
    return name
      .replace(/[^\w\s&.'-]/g, '') // Remove special chars except common business ones
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim()
      .toUpperCase();
  }

  private extractAmount(text: string): number | undefined {
    // Enhanced currency patterns for multiple currencies with better detection
    const currencyPatterns = [
      // High priority: Total/Grand Total patterns
      { pattern: /(?:grand\s+)?total[:\s]*\$\s*([\d,]+\.?\d*)/gi, currency: 'USD', priority: 10 },
      { pattern: /(?:grand\s+)?total[:\s]*₹\s*([\d,]+\.?\d*)/gi, currency: 'INR', priority: 10 },
      { pattern: /(?:grand\s+)?total[:\s]*€\s*([\d,]+\.?\d*)/gi, currency: 'EUR', priority: 10 },
      { pattern: /(?:grand\s+)?total[:\s]*£\s*([\d,]+\.?\d*)/gi, currency: 'GBP', priority: 10 },
      
      // Amount Due/Balance patterns
      { pattern: /(?:amount\s+due|balance)[:\s]*\$\s*([\d,]+\.?\d*)/gi, currency: 'USD', priority: 9 },
      { pattern: /(?:amount\s+due|balance)[:\s]*₹\s*([\d,]+\.?\d*)/gi, currency: 'INR', priority: 9 },
      { pattern: /(?:amount\s+due|balance)[:\s]*€\s*([\d,]+\.?\d*)/gi, currency: 'EUR', priority: 9 },
      { pattern: /(?:amount\s+due|balance)[:\s]*£\s*([\d,]+\.?\d*)/gi, currency: 'GBP', priority: 9 },
      
      // Net/Final amount patterns
      { pattern: /(?:net|final)\s+amount[:\s]*\$\s*([\d,]+\.?\d*)/gi, currency: 'USD', priority: 8 },
      { pattern: /(?:net|final)\s+amount[:\s]*₹\s*([\d,]+\.?\d*)/gi, currency: 'INR', priority: 8 },
      
      // Standard currency patterns
      { pattern: /total[:\s]*\$\s*([\d,]+\.?\d*)/gi, currency: 'USD', priority: 7 },
      { pattern: /amount[:\s]*\$\s*([\d,]+\.?\d*)/gi, currency: 'USD', priority: 6 },
      
      // INR patterns
      { pattern: /total[:\s]*₹\s*([\d,]+\.?\d*)/gi, currency: 'INR', priority: 7 },
      { pattern: /amount[:\s]*₹\s*([\d,]+\.?\d*)/gi, currency: 'INR', priority: 6 },
      { pattern: /rs\.?\s*([\d,]+\.?\d*)/gi, currency: 'INR', priority: 4 },
      { pattern: /inr\s*([\d,]+\.?\d*)/gi, currency: 'INR', priority: 4 },
      
      // EUR patterns
      { pattern: /total[:\s]*€\s*([\d,]+\.?\d*)/gi, currency: 'EUR', priority: 7 },
      { pattern: /€\s*([\d,]+\.?\d*)/g, currency: 'EUR', priority: 5 },
      { pattern: /eur\s*([\d,]+\.?\d*)/gi, currency: 'EUR', priority: 4 },
      
      // GBP patterns
      { pattern: /total[:\s]*£\s*([\d,]+\.?\d*)/gi, currency: 'GBP', priority: 7 },
      { pattern: /£\s*([\d,]+\.?\d*)/g, currency: 'GBP', priority: 5 },
      { pattern: /gbp\s*([\d,]+\.?\d*)/gi, currency: 'GBP', priority: 4 },
      
      // Generic currency symbol patterns (lower priority)
      { pattern: /\$\s*([\d,]+\.\d{2})/g, currency: 'USD', priority: 3 },
      { pattern: /₹\s*([\d,]+\.?\d*)/g, currency: 'INR', priority: 3 },
      
      // Generic total patterns (fallback)
      { pattern: /total[:\s]*([\d,]+\.?\d*)/gi, currency: 'USD', priority: 2 },
      { pattern: /amount[:\s]*([\d,]+\.?\d*)/gi, currency: 'USD', priority: 1 }
    ];

    // Sort patterns by priority
    const sortedPatterns = currencyPatterns.sort((a, b) => (b.priority || 0) - (a.priority || 0));
    
    const allAmounts: Array<{ amount: number; currency: string; priority: number }> = [];
    
    for (const { pattern, currency, priority } of sortedPatterns) {
      const matches = [...text.matchAll(pattern)];
      
      for (const match of matches) {
        const numMatch = match[1];
        if (numMatch) {
          const amount = parseFloat(numMatch.replace(/,/g, ''));
          if (amount > 0 && amount < 1000000) { // Reasonable amount range
            allAmounts.push({ amount, currency, priority: priority || 0 });
          }
        }
      }
    }
    
    if (allAmounts.length > 0) {
      // Sort by priority first, then by amount
      allAmounts.sort((a, b) => {
        if (a.priority !== b.priority) {
          return b.priority - a.priority;
        }
        return b.amount - a.amount;
      });
      
      const selectedAmount = allAmounts[0];
      return this.convertToUSD(selectedAmount.amount, selectedAmount.currency);
    }
    
    return undefined;
  }

  private convertToUSD(amount: number, currency: string): number {
    // Exchange rates (you can update these or fetch from an API)
    const exchangeRates: { [key: string]: number } = {
      'USD': 1.0,
      'INR': 0.012,     // 1 INR = 0.012 USD (approximate)
      'EUR': 1.09,      // 1 EUR = 1.09 USD (approximate)
      'GBP': 1.27,      // 1 GBP = 1.27 USD (approximate)
      'CAD': 0.74,      // 1 CAD = 0.74 USD (approximate)
      'AUD': 0.66,      // 1 AUD = 0.66 USD (approximate)
      'JPY': 0.0067,    // 1 JPY = 0.0067 USD (approximate)
    };

    const rate = exchangeRates[currency.toUpperCase()] || 1.0;
    return amount * rate;
  }

  private extractDate(text: string): string | undefined {
    // Enhanced date patterns with priority scoring
    const datePatterns = [
      // High priority: Common receipt date formats
      { pattern: /(\d{1,2}\/\d{1,2}\/\d{4})/g, score: 10 },
      { pattern: /(\d{1,2}-\d{1,2}-\d{4})/g, score: 10 },
      { pattern: /(\d{4}-\d{1,2}-\d{1,2})/g, score: 9 },
      
      // Medium priority: Text date formats
      { pattern: /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2},?\s+\d{4}/gi, score: 8 },
      { pattern: /\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{4}/gi, score: 8 },
      
      // International formats
      { pattern: /(\d{1,2}\.\d{1,2}\.\d{4})/g, score: 7 }, // European format
      { pattern: /(\d{4}\/\d{1,2}\/\d{1,2})/g, score: 6 }, // Asian format
      
      // Partial year formats
      { pattern: /(\d{1,2}\/\d{1,2}\/\d{2})/g, score: 5 },
      { pattern: /(\d{1,2}-\d{1,2}-\d{2})/g, score: 5 },
      
      // Time with date (extract date part)
      { pattern: /(\d{1,2}\/\d{1,2}\/\d{4})\s+\d{1,2}:\d{2}/g, score: 9 },
      { pattern: /(\d{4}-\d{1,2}-\d{1,2})\s+\d{1,2}:\d{2}/g, score: 9 }
    ];

    const candidates: Array<{ date: string; score: number }> = [];

    for (const { pattern, score } of datePatterns) {
      const matches = [...text.matchAll(pattern)];
      
      for (const match of matches) {
        let dateStr = match[1] || match[0];
        
        // Convert 2-digit years to 4-digit
        if (dateStr.match(/\/\d{2}$/) || dateStr.match(/-\d{2}$/)) {
          const year = parseInt(dateStr.slice(-2));
          const fullYear = year > 50 ? 1900 + year : 2000 + year;
          dateStr = dateStr.slice(0, -2) + fullYear;
        }
        
        // Validate date makes sense (not in future, not too old)
        const parsedDate = new Date(dateStr);
        const now = new Date();
        const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        
        if (parsedDate >= oneYearAgo && parsedDate <= tomorrow) {
          candidates.push({ date: dateStr, score });
        }
      }
    }

    if (candidates.length > 0) {
      // Sort by score (highest first)
      candidates.sort((a, b) => b.score - a.score);
      return this.formatDate(candidates[0].date);
    }
    
    return new Date().toISOString().split('T')[0]; // Default to today
  }

  private formatDate(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      return date.toISOString().split('T')[0]; // Return YYYY-MM-DD format
    } catch {
      return new Date().toISOString().split('T')[0];
    }
  }

  private extractItems(lines: string[]): string[] {
    const items: string[] = [];
    
    // Enhanced patterns for item detection
    const pricePatterns = [
      /\$\d+\.?\d*/,     // USD
      /₹\d+\.?\d*/,      // INR
      /€\d+\.?\d*/,      // EUR
      /£\d+\.?\d*/,      // GBP
      /\d+\.\d{2}/       // Generic price format
    ];
    
    // Skip lines that are not likely to be items
    const skipPatterns = [
      /total/i, /subtotal/i, /tax/i, /discount/i, /amount/i,
      /balance/i, /change/i, /tender/i, /payment/i, /cash/i,
      /card/i, /credit/i, /debit/i, /visa/i, /mastercard/i,
      /receipt/i, /invoice/i, /order/i, /transaction/i,
      /thank\s+you/i, /visit\s+us/i, /customer/i,
      /^\d+\/\d+\/\d+/, /^\d{1,2}:\d{2}/, /^store/i,
      /phone/i, /address/i, /^www\./i, /\.com/i
    ];
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip empty or very short lines
      if (trimmedLine.length < 3) continue;
      
      // Skip non-item lines
      if (skipPatterns.some(pattern => pattern.test(trimmedLine))) {
        continue;
      }
      
      // Look for lines that might be items (have prices or quantities)
      let hasPrice = false;
      for (const pricePattern of pricePatterns) {
        if (pricePattern.test(trimmedLine)) {
          hasPrice = true;
          break;
        }
      }
      
      if (hasPrice) {
        // Clean up the line to extract item name
        let cleaned = trimmedLine;
        
        // Remove prices
        for (const pricePattern of pricePatterns) {
          cleaned = cleaned.replace(pricePattern, '');
        }
        
        // Remove quantities like "2x", "3 @", etc.
        cleaned = cleaned.replace(/\d+\s*[x@×]\s*/gi, '');
        cleaned = cleaned.replace(/\s*@\s*\d+/gi, '');
        
        // Remove common item line artifacts
        cleaned = cleaned.replace(/^\d+\s*/, ''); // Leading numbers
        cleaned = cleaned.replace(/\s+\d+$/, ''); // Trailing numbers
        cleaned = cleaned.trim();
        
        if (cleaned.length > 2 && cleaned.length < 50) {
          items.push(cleaned);
        }
      }
    }
    
    return items.slice(0, 15); // Increased limit to 15 items
  }

  // Generate receipt data with smart categorization
  generateReceiptData(ocrResult: OCRResult): ReceiptData {
    const merchant = ocrResult.merchant || 'Local Store';
    const amount = ocrResult.amount || 0;
    const date = ocrResult.date || new Date().toISOString().split('T')[0];
    const items = ocrResult.items || [];
    
    // Smart categorization based on merchant name and items
    const category = this.categorizeReceipt(merchant, items);
    const location = this.extractLocation(merchant, ocrResult.text);

    return {
      merchant_name: merchant,
      amount,
      date,
      items,
      category,
      location
    };
  }

  private categorizeReceipt(merchant: string, items: string[]): string {
    const merchantLower = merchant.toLowerCase();
    const itemsText = items.join(' ').toLowerCase();

    // Enhanced categorization with strong focus on Indian patterns
    
    // Grocery/Food stores - Indian focused
    if (this.matchesPattern(merchantLower, [
        // Indian grocery chains
        'reliance fresh', 'reliance smart', 'big bazaar', 'dmart', 'spencers', 'more', 'easyday', 'heritage fresh',
        'nilgiris', 'foodworld', 'star bazaar', 'hypercity', 'nature fresh', 'supermarket', 'kirana',
        // General patterns
        'market', 'grocery', 'mart', 'fresh', 'food', 'provisions', 'stores', 'retail',
        // International (fallback)
        'walmart', 'target', 'kroger', 'whole foods', 'tesco', 'sainsbury'
      ]) || this.matchesPattern(itemsText, [
        // Indian grocery items
        'rice', 'dal', 'atta', 'flour', 'oil', 'ghee', 'masala', 'spices', 'turmeric', 'cumin',
        'mustard', 'onion', 'potato', 'tomato', 'vegetables', 'fruits', 'milk', 'curd', 'paneer',
        'bread', 'biscuits', 'tea', 'coffee', 'sugar', 'salt', 'pulses', 'grains'
      ])) {
      return 'grocery';
    }

    // Restaurants/Food delivery - Indian focused
    if (this.matchesPattern(merchantLower, [
        // Indian restaurants and chains
        'dhaba', 'restaurant', 'hotel', 'cafe', 'canteen', 'mess', 'tiffin', 'bhojanalaya',
        'haldirams', 'bikanervala', 'saravana bhavan', 'udupi', 'cafe coffee day', 'ccd',
        'barista', 'costa coffee', 'starbucks', 'pizza hut', 'dominos', 'kfc', 'mcdonalds',
        'burger king', 'subway', 'baskin robbins', 'nirulas',
        // Food delivery
        'zomato', 'swiggy', 'ubereats', 'foodpanda', 'dunzo', 'grofers food'
      ]) || this.matchesPattern(itemsText, [
        // Indian food items
        'biryani', 'dosa', 'idli', 'vada', 'samosa', 'chaat', 'paratha', 'naan', 'roti',
        'curry', 'dal', 'rice', 'thali', 'masala', 'chai', 'lassi', 'kulfi',
        // General food items
        'meal', 'drink', 'coffee', 'tea', 'sandwich', 'salad', 'soup', 'dessert'
      ])) {
      return 'restaurant';
    }

    // Transportation (Gas/Fuel/Parking) - Indian focused
    if (this.matchesPattern(merchantLower, [
        // Indian fuel companies
        'indian oil', 'ioc', 'bharat petroleum', 'bpcl', 'hindustan petroleum', 'hpcl',
        'reliance petroleum', 'shell', 'essar oil', 'nayara energy',
        // General fuel terms
        'petrol pump', 'fuel station', 'gas station', 'diesel', 'petrol',
        // Transportation services
        'uber', 'ola', 'rapido', 'auto', 'taxi', 'cab', 'rickshaw',
        'metro', 'dmrc', 'bmtc', 'best', 'parking', 'toll', 'fastag'
      ]) || this.matchesPattern(itemsText, [
        'petrol', 'diesel', 'fuel', 'litre', 'liter', 'octane', 'parking', 'toll', 'ride', 'trip'
      ])) {
      return 'transportation';
    }

    // Shopping/Retail - Indian focused
    if (this.matchesPattern(merchantLower, [
        // Indian e-commerce and retail
        'flipkart', 'amazon', 'myntra', 'ajio', 'nykaa', 'meesho', 'snapdeal', 'paytm mall',
        'shoppers stop', 'lifestyle', 'pantaloons', 'westside', 'max fashion', 'brand factory',
        'reliance trends', 'central', 'phoenix mills', 'inorbit mall', 'forum mall',
        // General retail
        'store', 'shop', 'retail', 'mall', 'outlet', 'plaza', 'center', 'market',
        // International brands
        'h&m', 'zara', 'uniqlo', 'nike', 'adidas', 'puma', 'reebok'
      ])) {
      return 'retail';
    }

    // Entertainment - Indian focused
    if (this.matchesPattern(merchantLower, [
        // Indian entertainment
        'pvr', 'inox', 'cinepolis', 'movie', 'cinema', 'multiplex', 'theatre', 'theater',
        'bookmyshow', 'paytm movies', 'fandango',
        // Streaming and digital
        'netflix', 'amazon prime', 'hotstar', 'zee5', 'voot', 'sonyliv', 'eros now',
        'spotify', 'gaana', 'wynk', 'jiosaavn', 'hungama',
        // Gaming
        'gaming', 'playstation', 'xbox', 'steam', 'google play', 'app store'
      ])) {
      return 'entertainment';
    }

    // Healthcare - Indian focused
    if (this.matchesPattern(merchantLower, [
        // Indian healthcare chains
        'apollo', 'fortis', 'max', 'manipal', 'narayana', 'aster', 'columbia asia',
        'medanta', 'aiims', 'safdarjung', 'all india institute',
        // Pharmacies
        'apollo pharmacy', 'medplus', 'netmeds', '1mg', 'pharmeasy', 'chemist',
        'guardian pharmacy', 'wellness forever', 'mr. delivery',
        // General medical
        'hospital', 'clinic', 'medical', 'pharmacy', 'doctor', 'dentist', 'diagnostic'
      ])) {
      return 'healthcare';
    }

    // Utilities/Bills - Indian focused
    if (this.matchesPattern(merchantLower, [
        // Indian telecom
        'airtel', 'jio', 'reliance jio', 'vodafone', 'idea', 'vi', 'bsnl', 'mtnl',
        // Electricity boards
        'bescom', 'kseb', 'msedcl', 'tneb', 'apdcl', 'wbsedcl', 'upcl', 'pspcl',
        'delhi electricity', 'tata power', 'adani electricity', 'reliance energy',
        // Other utilities
        'paytm', 'phonepe', 'gpay', 'mobikwik', 'freecharge', 'utility', 'bill payment',
        'water bill', 'gas bill', 'internet', 'broadband', 'wifi'
      ])) {
      return 'utilities';
    }

    return 'other';
  }

  private matchesPattern(text: string, patterns: string[]): boolean {
    return patterns.some(pattern => text.includes(pattern));
  }

  private calculateConfidenceScore(parsedData: any, ocrText: string): number {
    let score = 0;
    let factors = 0;

    // Check if merchant was detected (worth 25%)
    if (parsedData.merchant && parsedData.merchant !== 'Local Store') {
      score += 0.25;
    }
    factors++;

    // Check if amount was detected (worth 30%)
    if (parsedData.amount && parsedData.amount > 0) {
      score += 0.30;
    }
    factors++;

    // Check if date was detected (worth 20%)
    if (parsedData.date) {
      score += 0.20;
    }
    factors++;

    // Check if items were detected (worth 15%)
    if (parsedData.items && parsedData.items.length > 0) {
      score += 0.15;
    }
    factors++;

    // Check text quality (worth 10%)
    const textQuality = this.assessTextQuality(ocrText);
    score += textQuality * 0.10;
    factors++;

    return Math.min(1.0, score); // Cap at 1.0
  }

  private assessTextQuality(text: string): number {
    if (!text || text.length < 10) return 0;

    let quality = 0;
    let checks = 0;

    // Check for reasonable text length
    if (text.length > 50) {
      quality += 0.2;
    }
    checks++;

    // Check for presence of numbers (receipts should have prices)
    if (/\d/.test(text)) {
      quality += 0.3;
    }
    checks++;

    // Check for currency symbols
    if (/[\$₹€£]/.test(text)) {
      quality += 0.3;
    }
    checks++;

    // Check for common receipt keywords
    if (/total|amount|price|receipt|invoice/i.test(text)) {
      quality += 0.2;
    }
    checks++;

    return quality;
  }

  private detectCurrencyFromText(text: string): string {
    // Priority order for currency detection
    if (/\$|usd|dollar/i.test(text)) return 'USD';
    if (/₹|inr|rupee/i.test(text)) return 'INR';
    if (/€|eur|euro/i.test(text)) return 'EUR';
    if (/£|gbp|pound/i.test(text)) return 'GBP';
    if (/cad|canadian/i.test(text)) return 'CAD';
    if (/aud|australian/i.test(text)) return 'AUD';
    if (/¥|jpy|yen/i.test(text)) return 'JPY';
    
    return 'USD'; // Default fallback
  }

  private extractLocation(merchant: string, fullText?: string): string {
    const searchText = fullText ? `${merchant} ${fullText}` : merchant;
    const textLower = searchText.toLowerCase();
    
    // Check if this is an Indian receipt (rupee signs or Indian context)
    const isIndianReceipt = /₹|inr|rupee|india/i.test(searchText) || 
                           this.containsIndianContexts(searchText);
    
    // Enhanced location detection with Indian priority
    const locationPatterns = [
      // High priority: Full address patterns (Indian style)
      { pattern: /(\d+[\w\s]+(road|rd|street|st|lane|main|cross|nagar|colony|society|apartment|flat)[\s,]*[\w\s]*)/gi, priority: 10 },
      
      // US Cities with higher accuracy
      { pattern: /\b(new\s+york|nyc)\b/gi, location: 'New York, NY', priority: 9 },
      { pattern: /\b(los\s+angeles|la)\b/gi, location: 'Los Angeles, CA', priority: 9 },
      { pattern: /\bchicago\b/gi, location: 'Chicago, IL', priority: 9 },
      { pattern: /\bhouston\b/gi, location: 'Houston, TX', priority: 9 },
      { pattern: /\bmiami\b/gi, location: 'Miami, FL', priority: 9 },
      { pattern: /\bboston\b/gi, location: 'Boston, MA', priority: 9 },
      { pattern: /\bseattle\b/gi, location: 'Seattle, WA', priority: 9 },
      { pattern: /\b(san\s+francisco|sf)\b/gi, location: 'San Francisco, CA', priority: 9 },
      { pattern: /\blas\s+vegas\b/gi, location: 'Las Vegas, NV', priority: 9 },
      { pattern: /\bphoenix\b/gi, location: 'Phoenix, AZ', priority: 9 },
      { pattern: /\bdenver\b/gi, location: 'Denver, CO', priority: 9 },
      { pattern: /\batlanta\b/gi, location: 'Atlanta, GA', priority: 9 },
      
      // Indian Cities
      { pattern: /\bmumbai\b/gi, location: 'Mumbai, India', priority: 9 },
      { pattern: /\b(delhi|new\s+delhi)\b/gi, location: 'Delhi, India', priority: 9 },
      { pattern: /\b(bangalore|bengaluru)\b/gi, location: 'Bangalore, India', priority: 9 },
      { pattern: /\bhyderabad\b/gi, location: 'Hyderabad, India', priority: 9 },
      { pattern: /\bchennai\b/gi, location: 'Chennai, India', priority: 9 },
      { pattern: /\bkolkata\b/gi, location: 'Kolkata, India', priority: 9 },
      { pattern: /\bpune\b/gi, location: 'Pune, India', priority: 9 },
      { pattern: /\bahmedabad\b/gi, location: 'Ahmedabad, India', priority: 9 },
      { pattern: /\bgurgaon\b/gi, location: 'Gurgaon, India', priority: 9 },
      { pattern: /\bnoida\b/gi, location: 'Noida, India', priority: 9 },
      
      // UK Cities
      { pattern: /\blondon\b/gi, location: 'London, UK', priority: 9 },
      { pattern: /\bmanchester\b/gi, location: 'Manchester, UK', priority: 9 },
      { pattern: /\bbirmingham\b/gi, location: 'Birmingham, UK', priority: 9 },
      { pattern: /\bliverpool\b/gi, location: 'Liverpool, UK', priority: 9 },
      { pattern: /\bbristol\b/gi, location: 'Bristol, UK', priority: 9 },
      
      // International Cities
      { pattern: /\btoronto\b/gi, location: 'Toronto, Canada', priority: 9 },
      { pattern: /\bvancouver\b/gi, location: 'Vancouver, Canada', priority: 9 },
      { pattern: /\bsydney\b/gi, location: 'Sydney, Australia', priority: 9 },
      { pattern: /\bmelbourne\b/gi, location: 'Melbourne, Australia', priority: 9 },
      { pattern: /\bsingapore\b/gi, location: 'Singapore', priority: 9 },
      { pattern: /\bhong\s+kong\b/gi, location: 'Hong Kong', priority: 9 },
      { pattern: /\bdubai\b/gi, location: 'Dubai, UAE', priority: 9 },
      { pattern: /\bparis\b/gi, location: 'Paris, France', priority: 9 },
      { pattern: /\bberlin\b/gi, location: 'Berlin, Germany', priority: 9 },
      { pattern: /\btokyo\b/gi, location: 'Tokyo, Japan', priority: 9 },
      
      // State/Province patterns
      { pattern: /\b(CA|california)\b/gi, location: 'California, USA', priority: 7 },
      { pattern: /\b(NY|new\s+york\s+state)\b/gi, location: 'New York, USA', priority: 7 },
      { pattern: /\b(TX|texas)\b/gi, location: 'Texas, USA', priority: 7 },
      { pattern: /\b(FL|florida)\b/gi, location: 'Florida, USA', priority: 7 },
      { pattern: /\b(IL|illinois)\b/gi, location: 'Illinois, USA', priority: 7 },
      
      // Country patterns
      { pattern: /\bindia\b/gi, location: 'India', priority: 6 },
      { pattern: /\b(uk|united\s+kingdom|britain)\b/gi, location: 'United Kingdom', priority: 6 },
      { pattern: /\bcanada\b/gi, location: 'Canada', priority: 6 },
      { pattern: /\baustralia\b/gi, location: 'Australia', priority: 6 },
      { pattern: /\b(usa|united\s+states)\b/gi, location: 'United States', priority: 6 },
      
      // ZIP code patterns (US)
      { pattern: /\b\d{5}(-\d{4})?\b/g, priority: 5 },
      
      // Postal code patterns (Canada)
      { pattern: /\b[A-Z]\d[A-Z]\s*\d[A-Z]\d\b/gi, priority: 5 },
      
      // PIN code patterns (India)
      { pattern: /\b\d{6}\b/g, priority: 4 }
    ];

    const candidates: Array<{ location: string; priority: number }> = [];

    for (const { pattern, location, priority } of locationPatterns) {
      const matches = [...textLower.matchAll(pattern)];
      
      for (const match of matches) {
        if (location) {
          candidates.push({ location, priority: priority || 0 });
        } else if (match[0]) {
          // For address patterns, clean up and use the match
          const cleanLocation = match[0].trim().replace(/\s+/g, ' ');
          candidates.push({ location: cleanLocation, priority: priority || 0 });
        }
      }
    }

    if (candidates.length > 0) {
      // Sort by priority (highest first)
      candidates.sort((a, b) => b.priority - a.priority);
      return candidates[0].location;
    }
    
    // Default to India if Indian receipt detected
    if (isIndianReceipt) {
      return 'India';
    }
    
    return 'Local Area';
  }

  // Helper method to detect Indian context
  private containsIndianContexts(text: string): boolean {
    const indianKeywords = [
      'gstin', 'gst', 'pan', 'cin', 'fssai', 'lic', 'pf', 'esi',
      'reliance', 'tata', 'bharti', 'adani', 'ambani', 'bajaj',
      'mumbai', 'delhi', 'bangalore', 'hyderabad', 'chennai', 'kolkata',
      'pune', 'ahmedabad', 'surat', 'jaipur', 'lucknow', 'kanpur',
      'nagpur', 'visakhapatnam', 'bhopal', 'patna', 'ludhiana',
      'agra', 'nashik', 'faridabad', 'meerut', 'rajkot', 'kalyan',
      'vasai', 'varanasi', 'srinagar', 'dhanbad', 'jodhpur', 'amritsar',
      'raipur', 'allahabad', 'coimbatore', 'jabalpur', 'gwalior',
      'maharashtra', 'karnataka', 'tamil nadu', 'uttar pradesh', 'west bengal',
      'gujarat', 'rajasthan', 'kerala', 'haryana', 'punjab', 'telangana',
      'odisha', 'assam', 'jharkhand', 'chhattisgarh', 'uttarakhand'
    ];
    
    return indianKeywords.some(keyword => 
      text.toLowerCase().includes(keyword.toLowerCase())
    );
  }

}

export const ocrService = new OCRService();