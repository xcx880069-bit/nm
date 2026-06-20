import { useEffect, useRef, useCallback } from "react";
import { AppState, Platform } from "react-native";
import { useAppStore } from "@store/useAppStore";

const PROBE_URL = "https://api.ipify.org?format=json";
const PROBE_TIMEOUT_MS = 4_000;
const PROBE_INTERVAL_MS = 30_000;

export function useOffline() {
  const { isOffline, setOffline } = useAppStore();
  const hasChecked = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  const probe = useCallback(() => {
    if (!isMountedRef.current) return;
    fetch(PROBE_URL, {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
      .then(() => {
        if (isMountedRef.current) setOffline(false);
      })
      .catch(() => {
        if (isMountedRef.current) setOffline(true);
      });
  }, [setOffline]);

  useEffect(() => {
    isMountedRef.current = true;

    if (!hasChecked.current) {
      hasChecked.current = true;
      probe();
    }

    if (Platform.OS === "web") {
      const handleOnline = () => {
        if (isMountedRef.current) setOffline(false);
      };
      const handleOffline = () => {
        if (isMountedRef.current) setOffline(true);
      };
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);
      return () => {
        isMountedRef.current = false;
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") probe();
    });

    intervalRef.current = setInterval(() => {
      if (isMountedRef.current) probe();
    }, PROBE_INTERVAL_MS);

    return () => {
      isMountedRef.current = false;
      appStateSub.remove();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [probe, setOffline]);

  return isOffline;
}
