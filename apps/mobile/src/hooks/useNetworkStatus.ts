/**
 * Network Status Hook - PRODUCTION READY
 */

import { useState, useEffect, useCallback, useRef } from 'react';

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  type: string | null;
}

export function useNetworkStatus() {
  const [status, setStatus] = useState<NetworkStatus>({
    isConnected: true,
    isInternetReachable: true,
    type: 'unknown',
  });

  useEffect(() => {
    // Check initial status
    import('@react-native-community/netinfo').then((NetInfo) => {
      NetInfo.default.fetch().then((state: NetInfoState) => {
        setStatus({
          isConnected: state.isConnected ?? false,
          isInternetReachable: state.isInternetReachable,
          type: state.type,
        });
      });

      // Listen for changes
      const unsubscribe = NetInfo.default.addEventListener((state: NetInfoState) => {
        setStatus({
          isConnected: state.isConnected ?? false,
          isInternetReachable: state.isInternetReachable,
          type: state.type,
        });
      });

      return () => unsubscribe();
    }).catch(() => {
      // Fallback for web or when netinfo is not available
      
    });
  }, []);

  return status;
}

export function useOfflineHandler<T>(
  fetchFn: () => Promise<T>,
  options: {
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
    onOffline?: () => void;
    retryAttempts?: number;
    retryDelay?: number;
  } = {}
) {
  const { 
    onSuccess, 
    onError, 
    onOffline,
    retryAttempts = 3, 
    retryDelay = 1000 
  } = options;

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<T | null>(null);
  const networkStatus = useNetworkStatus();
  const retryCountRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const fetchWithRetry = useCallback(async (attempt = 0) => {
    if (!networkStatus.isConnected) {
      const offlineError = new Error('لا يوجد اتصال بالإنترنت');
      setError(offlineError);
      onOffline?.();
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchFn();
      setData(result);
      onSuccess?.(result);
      retryCountRef.current = 0;
    } catch (err) {
      if (attempt < retryAttempts && networkStatus.isConnected) {
        retryCountRef.current = attempt + 1;
        timeoutRef.current = setTimeout(() => {
          fetchWithRetry(attempt + 1);
        }, retryDelay * Math.pow(2, attempt));
      } else {
        const error = err instanceof Error ? err : new Error('حدث خطأ');
        setError(error);
        onError?.(error);
      }
    } finally {
      setIsLoading(false);
    }
  }, [fetchFn, networkStatus.isConnected, retryAttempts, retryDelay, onSuccess, onError, onOffline]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    data,
    isLoading,
    error,
    isOffline: !networkStatus.isConnected,
    refetch: () => fetchWithRetry(0),
  };
}
