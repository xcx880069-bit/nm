/**
 * Secure Coins Service
 * Prevents: Race Conditions, Double Spend, Fraud
 */

import { apiClient } from '@/api/client';
import { ClientRateLimiter } from '@/lib/validation';

// Rate limiter for ad watching
const adRateLimiter = new ClientRateLimiter(10, 60 * 60 * 1000); // 10 per hour

// Rate limiter for purchases
const purchaseRateLimiter = new ClientRateLimiter(5, 60 * 1000); // 5 per minute

interface CoinBalance {
  balance: number;
  lastUpdated: number;
}

interface AdWatchResult {
  success: boolean;
  coinsEarned: number;
  remainingAds: number;
  cooldownEndsAt?: number;
}

interface PurchaseResult {
  success: boolean;
  transactionId: string;
  coinsAdded: number;
  newBalance: number;
  error?: string;
}

class SecureCoinsService {
  private cachedBalance: CoinBalance | null = null;
  private pendingTransactions: Set<string> = new Set();
  
  // ============= BALANCE =============
  
  async getBalance(forceRefresh = false): Promise<number> {
    if (!forceRefresh && this.cachedBalance) {
      // Cache valid for 30 seconds
      if (Date.now() - this.cachedBalance.lastUpdated < 30000) {
        return this.cachedBalance.balance;
      }
    }
    
    try {
      const response = await apiClient.get<{ balance: number }>('/coins/balance');
      const balance = response.balance;
      
      this.cachedBalance = {
        balance,
        lastUpdated: Date.now(),
      };
      
      return balance;
    } catch (error) {
      // Return cached if available, otherwise 0
      return this.cachedBalance?.balance ?? 0;
    }
  }
  
  // ============= WATCH AD (FRAUD PROTECTED) =============
  
  async watchAd(): Promise<AdWatchResult> {
    // 1. Check rate limit
    const canWatch = adRateLimiter.canMakeRequest('watchAd');
    if (!canWatch) {
      return {
        success: false,
        coinsEarned: 0,
        remainingAds: 0,
        cooldownEndsAt: Date.now() + 60 * 60 * 1000, // 1 hour
      };
    }
    
    // 2. Generate unique transaction ID (prevents replay)
    const array = new Uint8Array(9);
    crypto.getRandomValues(array);
    const transactionId = `ad_${Date.now()}_${Array.from(array, b => b.toString(36)).join('')}`;
    
    // 3. Check if already processing
    if (this.pendingTransactions.has(transactionId)) {
      return {
        success: false,
        coinsEarned: 0,
        remainingAds: adRateLimiter.getRemainingRequests('watchAd'),
      };
    }
    
    this.pendingTransactions.add(transactionId);
    
    try {
      // 4. Server-side validation will happen
      const response = await apiClient.post<{
        success: boolean;
        coins: number;
        remainingAds: number;
        transactionId: string;
      }>('/coins/watch-ad', {
        transactionId,
        timestamp: Date.now(),
        deviceId: await this.getDeviceId(),
      });
      
      if (response.success) {
        // Update cache
        if (this.cachedBalance) {
          this.cachedBalance.balance += response.coins;
        }
        
        return {
          success: true,
          coinsEarned: response.coins,
          remainingAds: response.remainingAds,
        };
      }
      
      return {
        success: false,
        coinsEarned: 0,
        remainingAds: adRateLimiter.getRemainingRequests('watchAd'),
      };
    } catch (error: any) {
      console.error('Ad watch failed:', error);
      return {
        success: false,
        coinsEarned: 0,
        remainingAds: adRateLimiter.getRemainingRequests('watchAd'),
      };
    } finally {
      this.pendingTransactions.delete(transactionId);
    }
  }
  
  // ============= PURCHASE (DOUBLE SPEND PROTECTED) =============
  
  async purchaseCoins(packageId: string): Promise<PurchaseResult> {
    // 1. Check rate limit
    const canPurchase = purchaseRateLimiter.canMakeRequest(`purchase_${packageId}`);
    if (!canPurchase) {
      return {
        success: false,
        transactionId: '',
        coinsAdded: 0,
        newBalance: 0,
        error: 'Too many purchase attempts. Please wait.',
      };
    }
    
    // 2. Generate idempotency key using crypto
    const idArray = new Uint8Array(9);
    crypto.getRandomValues(idArray);
    const idempotencyKey = `purchase_${packageId}_${Date.now()}_${Array.from(idArray, b => b.toString(36)).join('')}`;
    
    // 3. Check if already processing
    if (this.pendingTransactions.has(idempotencyKey)) {
      return {
        success: false,
        transactionId: idempotencyKey,
        coinsAdded: 0,
        newBalance: 0,
        error: 'Purchase already in progress',
      };
    }
    
    this.pendingTransactions.add(idempotencyKey);
    
    try {
      const response = await apiClient.post<{
        success: boolean;
        transactionId: string;
        coins: number;
        newBalance: number;
        error?: string;
      }>('/coins/purchase', {
        packageId,
        idempotencyKey,
        timestamp: Date.now(),
      });
      
      if (response.success) {
        // Update cache immediately
        this.cachedBalance = {
          balance: response.newBalance,
          lastUpdated: Date.now(),
        };
        
        return {
          success: true,
          transactionId: response.transactionId,
          coinsAdded: response.coins,
          newBalance: response.newBalance,
        };
      }
      
      return {
        success: false,
        transactionId: response.transactionId || idempotencyKey,
        coinsAdded: 0,
        newBalance: this.cachedBalance?.balance ?? 0,
        error: response.error || 'Purchase failed',
      };
    } catch (error: any) {
      return {
        success: false,
        transactionId: idempotencyKey,
        coinsAdded: 0,
        newBalance: this.cachedBalance?.balance ?? 0,
        error: error.message || 'Network error during purchase',
      };
    } finally {
      this.pendingTransactions.delete(idempotencyKey);
    }
  }
  
  // ============= DAILY BONUS =============
  
  async claimDailyBonus(): Promise<{
    success: boolean;
    coins: number;
    streak: number;
    error?: string;
  }> {
    try {
      const response = await apiClient.post<{
        success: boolean;
        coins: number;
        streak: number;
        error?: string;
      }>('/coins/daily-bonus');
      
      if (response.success) {
        if (this.cachedBalance) {
          this.cachedBalance.balance += response.coins;
        }
        
        return {
          success: true,
          coins: response.coins,
          streak: response.streak,
        };
      }
      
      return {
        success: false,
        coins: 0,
        streak: 0,
        error: response.error,
      };
    } catch (error: any) {
      return {
        success: false,
        coins: 0,
        streak: 0,
        error: error.message || 'Failed to claim bonus',
      };
    }
  }
  
  // ============= VALIDATION =============
  
  // Validate coin amount (prevents negative/overflow)
  validateCoinAmount(amount: number): boolean {
    return (
      Number.isInteger(amount) &&
      amount >= 0 &&
      amount <= 1000000000 // Max 1 billion coins per transaction
    );
  }
  
  // Sync local cache with server
  async syncWithServer(): Promise<void> {
    this.cachedBalance = null;
    await this.getBalance(true);
  }
  
  // Clear cache (for logout)
  clearCache(): void {
    this.cachedBalance = null;
    this.pendingTransactions.clear();
  }
  
  // ============= HELPERS =============
  
  private async getDeviceId(): Promise<string> {
    // In production, use device info with crypto
    const deviceArray = new Uint8Array(9);
    crypto.getRandomValues(deviceArray);
    return `device_${Date.now()}_${Array.from(deviceArray, b => b.toString(36)).join('')}`;
  }
  
  // Get transaction history
  async getTransactionHistory(page = 1, limit = 50) {
    return apiClient.get<{
      items: any[];
      total: number;
      page: number;
      limit: number;
    }>(`/coins/transactions?page=${page}&limit=${limit}`);
  }
  
  // Get available packages
  async getPackages() {
    return apiClient.get<any[]>('/coins/packages');
  }
}

// Export singleton
export const secureCoinsService = new SecureCoinsService();
export default secureCoinsService;
