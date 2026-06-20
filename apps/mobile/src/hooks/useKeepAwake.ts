/**
 * useKeepAwake - Hook to keep the screen awake
 * 
 * ✅ Prevents screen from dimming/turning off during video playback
 * ✅ Uses expo-keep-awake for cross-platform support
 * ✅ Auto-deactivates when component unmounts
 */

import { useCallback, useEffect, useRef } from 'react';
import { Platform, NativeModules } from 'react-native';

// Try to use expo-keep-awake if available
let activateKeepAwake: (() => void) | null = null;
let deactivateKeepAwake: (() => void) | null = null;

try {
  const ExpoKeepAwake = require('expo-keep-awake');
  activateKeepAwake = ExpoKeepAwake.activateKeepAwake;
  deactivateKeepAwake = ExpoKeepAwake.deactivateKeepAwake;
} catch (error) {
  // expo-keep-awake not installed, will use fallback
  
}

// Fallback implementation using NativeModules for React Native
const useNativeKeepAwake = Platform.OS !== 'web' && NativeModules?.KeepAwake;

export interface UseKeepAwakeReturn {
  activate: () => void;
  deactivate: () => void;
  toggle: () => void;
}

export function useKeepAwake(tag?: string): UseKeepAwakeReturn {
  const isActiveRef = useRef(false);
  const tagRef = useRef(tag || 'HOXBOX_VIDEO');

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isActiveRef.current) {
        deactivateKeepAwake?.(tagRef.current);
      }
    };
  }, []);

  const activate = useCallback(() => {
    if (isActiveRef.current) return;
    
    try {
      // Try expo-keep-awake first
      if (activateKeepAwake) {
        activateKeepAwake(tagRef.current);
        isActiveRef.current = true;
        return;
      }
      
      // Fallback for React Native
      if (useNativeKeepAwake) {
        NativeModules.KeepAwake.activate(tagRef.current);
        isActiveRef.current = true;
        return;
      }
      
      // For web, use visibility API
      if (Platform.OS === 'web') {
        // Prevent screen sleep using Wake Lock API
        if ('wakeLock' in navigator) {
          try {
            (navigator as any).wakeLock.request('screen').then(() => {
              isActiveRef.current = true;
            }).catch(() => {
              // Wake lock not available or failed
            });
          } catch (e) {
            // Wake Lock API not supported
          }
        }
      }
    } catch (error) {
      // Error logged
    }
  }, []);

  const deactivate = useCallback(() => {
    if (!isActiveRef.current) return;
    
    try {
      // Try expo-keep-awake first
      if (deactivateKeepAwake) {
        deactivateKeepAwake(tagRef.current);
        isActiveRef.current = false;
        return;
      }
      
      // Fallback for React Native
      if (useNativeKeepAwake) {
        NativeModules.KeepAwake.deactivate(tagRef.current);
        isActiveRef.current = false;
        return;
      }
      
      // For web, release wake lock
      if (Platform.OS === 'web') {
        if ('wakeLock' in navigator) {
          try {
            const wakeLock = (navigator as any).wakeLock;
            if (wakeLock && wakeLock.release) {
              wakeLock.release();
            }
          } catch (e) {
            // Ignore
          }
        }
      }
    } catch (error) {
      // Error logged
    }
    
    isActiveRef.current = false;
  }, []);

  const toggle = useCallback(() => {
    if (isActiveRef.current) {
      deactivate();
    } else {
      activate();
    }
  }, [activate, deactivate]);

  return { activate, deactivate, toggle };
}

// Named export for direct usage
export { activateKeepAwake, deactivateKeepAwake };
export default useKeepAwake;
