export interface OCRAnalytics {
  id: string;
  timestamp: number;
  raw_text: string;
  merchant_detected: string;
  amount_detected: number;
  currency_detected: string;
  location_detected: string;
  category_detected: string;
  items_detected: string[];
  confidence_score: number;
  processing_time: number;
  file_type: string;
  file_size: number;
  user_address: string;
}

export interface AnalyticsInsight {
  type: 'merchant_accuracy' | 'location_accuracy' | 'category_distribution' | 'currency_usage' | 'processing_trends' | 'interesting_fact';
  title: string;
  description: string;
  value: string | number;
  percentage?: number;
  trend?: 'up' | 'down' | 'stable';
}

export interface WrappedAnalytics {
  total_scans: number;
  avg_confidence: number;
  top_merchants: Array<{ name: string; count: number; total_amount: number }>;
  location_breakdown: Array<{ location: string; count: number }>;
  currency_distribution: Array<{ currency: string; count: number; total_amount: number }>;
  category_accuracy: Array<{ category: string; count: number; avg_confidence: number }>;
  monthly_trends: Array<{ month: string; scans: number; avg_amount: number }>;
  processing_stats: {
    avg_processing_time: number;
    fastest_scan: number;
    slowest_scan: number;
    most_common_file_type: string;
  };
  insights: AnalyticsInsight[];
}

class AnalyticsService {
  private storageKey = 'aptos_receipts_ocr_analytics';

  // Save OCR analytics data
  saveOCRData(data: Omit<OCRAnalytics, 'id' | 'timestamp'>): void {
    try {
      const analytics: OCRAnalytics = {
        ...data,
        id: `ocr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
      };

      const existingData = this.getStoredData();
      existingData.push(analytics);

      // Keep only last 1000 entries to prevent storage overflow
      const limitedData = existingData.slice(-1000);
      
      localStorage.setItem(this.storageKey, JSON.stringify(limitedData));
    } catch (error) {
      console.error('Error saving OCR analytics:', error);
    }
  }

  // Get all stored OCR data
  private getStoredData(): OCRAnalytics[] {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error reading OCR analytics:', error);
      return [];
    }
  }

  // Get OCR data for specific user 
  getUserOCRData(userAddress: string): OCRAnalytics[] {
    const allData = this.getStoredData();
    return allData.filter(item => item.user_address === userAddress);
  }

  // Get wrapped analytics for user
  getWrappedAnalytics(userAddress: string, year?: number): WrappedAnalytics {
    const userData = this.getUserOCRData(userAddress);
    
    // Filter by year if specified
    const yearData = year 
      ? userData.filter(item => new Date(item.timestamp).getFullYear() === year)
      : userData;

    if (yearData.length === 0) {
      return this.getEmptyAnalytics();
    }

    return this.computeAnalytics(yearData);
  }

  private getEmptyAnalytics(): WrappedAnalytics {
    return {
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
        most_common_file_type: 'unknown',
      },
      insights: [],
    };
  }

  private computeAnalytics(data: OCRAnalytics[]): WrappedAnalytics {
    const totalScans = data.length;
    const avgConfidence = data.reduce((sum, item) => sum + item.confidence_score, 0) / totalScans;

    // Top merchants by frequency and amount
    const merchantMap = new Map<string, { count: number; total_amount: number }>();
    data.forEach(item => {
      const current = merchantMap.get(item.merchant_detected) || { count: 0, total_amount: 0 };
      merchantMap.set(item.merchant_detected, {
        count: current.count + 1,
        total_amount: current.total_amount + item.amount_detected,
      });
    });
    
    const topMerchants = Array.from(merchantMap.entries())
      .map(([name, stats]) => ({ name, ...stats }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Location breakdown
    const locationMap = new Map<string, number>();
    data.forEach(item => {
      const current = locationMap.get(item.location_detected) || 0;
      locationMap.set(item.location_detected, current + 1);
    });
    
    const locationBreakdown = Array.from(locationMap.entries())
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Currency distribution
    const currencyMap = new Map<string, { count: number; total_amount: number }>();
    data.forEach(item => {
      const current = currencyMap.get(item.currency_detected) || { count: 0, total_amount: 0 };
      currencyMap.set(item.currency_detected, {
        count: current.count + 1,
        total_amount: current.total_amount + item.amount_detected,
      });
    });
    
    const currencyDistribution = Array.from(currencyMap.entries())
      .map(([currency, stats]) => ({ currency, ...stats }))
      .sort((a, b) => b.count - a.count);

    // Category accuracy
    const categoryMap = new Map<string, { count: number; total_confidence: number }>();
    data.forEach(item => {
      const current = categoryMap.get(item.category_detected) || { count: 0, total_confidence: 0 };
      categoryMap.set(item.category_detected, {
        count: current.count + 1,
        total_confidence: current.total_confidence + item.confidence_score,
      });
    });
    
    const categoryAccuracy = Array.from(categoryMap.entries())
      .map(([category, stats]) => ({
        category,
        count: stats.count,
        avg_confidence: stats.total_confidence / stats.count,
      }))
      .sort((a, b) => b.count - a.count);

    // Monthly trends
    const monthlyMap = new Map<string, { scans: number; total_amount: number }>();
    data.forEach(item => {
      const date = new Date(item.timestamp);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const current = monthlyMap.get(monthKey) || { scans: 0, total_amount: 0 };
      monthlyMap.set(monthKey, {
        scans: current.scans + 1,
        total_amount: current.total_amount + item.amount_detected,
      });
    });
    
    const monthlyTrends = Array.from(monthlyMap.entries())
      .map(([month, stats]) => ({
        month,
        scans: stats.scans,
        avg_amount: stats.total_amount / stats.scans,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Processing stats
    const processingTimes = data.map(item => item.processing_time);
    const fileTypes = data.map(item => item.file_type);
    const fileTypeMap = new Map<string, number>();
    fileTypes.forEach(type => {
      fileTypeMap.set(type, (fileTypeMap.get(type) || 0) + 1);
    });
    
    const mostCommonFileType = Array.from(fileTypeMap.entries())
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'unknown';

    const processingStats = {
      avg_processing_time: processingTimes.reduce((sum, time) => sum + time, 0) / processingTimes.length,
      fastest_scan: Math.min(...processingTimes),
      slowest_scan: Math.max(...processingTimes),
      most_common_file_type: mostCommonFileType,
    };

    // Generate insights
    const insights = this.generateInsights(data, {
      topMerchants,
      locationBreakdown,
      currencyDistribution,
      categoryAccuracy,
      monthlyTrends,
      processingStats,
      avgConfidence,
    });

    return {
      total_scans: totalScans,
      avg_confidence: avgConfidence,
      top_merchants: topMerchants,
      location_breakdown: locationBreakdown,
      currency_distribution: currencyDistribution,
      category_accuracy: categoryAccuracy,
      monthly_trends: monthlyTrends,
      processing_stats: processingStats,
      insights,
    };
  }

  private generateInsights(data: OCRAnalytics[], computed: any): AnalyticsInsight[] {
    const insights: AnalyticsInsight[] = [];

    // Merchant accuracy insight
    if (computed.topMerchants.length > 0) {
      insights.push({
        type: 'merchant_accuracy',
        title: 'Top Merchant Detection',
        description: `Your most frequently detected merchant was ${computed.topMerchants[0].name}`,
        value: computed.topMerchants[0].count,
      });
    }

    // Currency usage insight
    if (computed.currencyDistribution.length > 1) {
      insights.push({
        type: 'currency_usage',
        title: 'Multi-Currency Spender',
        description: `You used ${computed.currencyDistribution.length} different currencies`,
        value: computed.currencyDistribution.length,
      });
    }

    // Processing speed insight
    if (computed.processingStats.avg_processing_time > 0) {
      insights.push({
        type: 'processing_trends',
        title: 'Lightning Fast Scanning',
        description: `Average processing time of ${computed.processingStats.avg_processing_time.toFixed(1)}ms`,
        value: `${computed.processingStats.avg_processing_time.toFixed(1)}ms`,
      });
    }

    // Confidence insight
    if (computed.avgConfidence > 0.8) {
      insights.push({
        type: 'interesting_fact',
        title: 'High Accuracy Scanner',
        description: `Your receipts had ${(computed.avgConfidence * 100).toFixed(1)}% average OCR accuracy`,
        value: `${(computed.avgConfidence * 100).toFixed(1)}%`,
      });
    }

    // Location diversity insight
    if (computed.locationBreakdown.length > 5) {
      insights.push({
        type: 'location_accuracy',
        title: 'World Traveler',
        description: `Receipts detected from ${computed.locationBreakdown.length} different locations`,
        value: computed.locationBreakdown.length,
      });
    }

    // File type preference
    if (computed.processingStats.most_common_file_type) {
      insights.push({
        type: 'interesting_fact',
        title: 'File Type Preference',
        description: `You prefer uploading ${computed.processingStats.most_common_file_type} files`,
        value: computed.processingStats.most_common_file_type,
      });
    }

    return insights.slice(0, 6); // Limit to 6 insights
  }

  // Clear all OCR data (for privacy/reset)
  clearOCRData(): void {
    try {
      localStorage.removeItem(this.storageKey);
    } catch (error) {
      console.error('Error clearing OCR analytics:', error);
    }
  }

  // Export OCR data for user
  exportUserData(userAddress: string): string {
    const userData = this.getUserOCRData(userAddress);
    return JSON.stringify(userData, null, 2);
  }
}

export const analyticsService = new AnalyticsService();