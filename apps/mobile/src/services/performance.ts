import { useCallback, useEffect, useRef, useMemo, useState } from "react";
import { logger } from "@monitoring/logger";

export function measureTime<T>(label: string, fn: () => T): T {
  const start = Date.now();
  const result = fn();
  const duration = Date.now() - start;
  if (process.env["EXPO_PUBLIC_ENV"] !== "production" && duration > 16) {
    logger.warn(`[Perf] ${label} took ${duration}ms`);
  }
  return result;
}

export async function measureTimeAsync<T>(
  label: string,
  fn: () => Promise<T>,
): Promise<T> {
  const start = Date.now();
  const result = await fn();
  const duration = Date.now() - start;
  if (process.env["EXPO_PUBLIC_ENV"] !== "production" && duration > 100) {
    logger.warn(`[Perf] ${label} took ${duration}ms`);
  }
  return result;
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delayMs: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, delayMs);
  };
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limitMs: number,
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    const now = Date.now();
    const remaining = limitMs - (now - lastCall);
    if (remaining <= 0) {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      lastCall = now;
      fn(...args);
    } else {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        lastCall = Date.now();
        timer = null;
        fn(...args);
      }, remaining);
    }
  };
}

export function useDebounce<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debouncedValue;
}

export function useDebouncedCallback<
  T extends (...args: unknown[]) => unknown,
>(callback: T, delayMs: number): (...args: Parameters<T>) => void {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  return useCallback(
    (...args: Parameters<T>) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        callbackRef.current(...args);
      }, delayMs);
    },
    [delayMs],
  );
}

export function useStableCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
): T {
  const ref = useRef(callback);
  ref.current = callback;
  return useCallback(
    (...args: Parameters<T>) => ref.current(...args),
    [],
  ) as T;
}

export function shallowEqual<T extends Record<string, unknown>>(
  a: T,
  b: T,
): boolean {
  if (a === b) return true;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

export function createMemoizedSelector<TState, TResult>(
  selector: (state: TState) => TResult,
  equalityFn: (a: TResult, b: TResult) => boolean = Object.is,
): (state: TState) => TResult {
  let lastState: TState | undefined;
  let lastResult: TResult | undefined;

  return (state: TState): TResult => {
    if (lastState !== undefined && Object.is(lastState, state)) {
      return lastResult as TResult;
    }
    const result = selector(state);
    if (
      lastResult !== undefined &&
      equalityFn(result, lastResult)
    ) {
      return lastResult as TResult;
    }
    lastState = state;
    lastResult = result;
    return result;
  };
}

export function useMemoPrevious<T>(
  value: T,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T {
  const ref = useRef<T>(value);
  return useMemo(() => {
    if (!isEqual(ref.current, value)) {
      ref.current = value;
    }
    return ref.current;
  }, [value, isEqual]);
}
