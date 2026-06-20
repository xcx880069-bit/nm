import { useEffect, useCallback, useRef, useState } from "react";
import { useAppStore } from "@store/useAppStore";
import { useAuth } from "@features/auth/AuthContext";
import { conflictResolver } from "@offline/conflictResolver";
import { syncEngine } from "@offline/syncEngine";
import { logger } from "@monitoring/logger";

const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY_MS = 3_000;
const BACKOFF_MULTIPLIER = 1.5;

export type QueueProcessStatus = "idle" | "processing" | "error" | "complete";

export function useOfflineQueue() {
  const {
    offlineQueue,
    dequeueOfflineAction,
    incrementRetry,
    setLastSyncedAt,
  } = useAppStore();
  const { recordWatch, toggleLike, submitRating, updateUser, isAuthenticated } = useAuth();
  const isOffline = useAppStore((s) => s.isOffline);
  const isProcessingRef = useRef(false);
  const [processStatus, setProcessStatus] = useState<QueueProcessStatus>("idle");
  const [lastError, setLastError] = useState<string | null>(null);

  const computeDelay = useCallback((retries: number): number => {
    return Math.min(
      INITIAL_RETRY_DELAY_MS * Math.pow(BACKOFF_MULTIPLIER, retries),
      60_000,
    );
  }, []);

  const processQueue = useCallback(async () => {
    if (isProcessingRef.current || isOffline || !isAuthenticated) return;
    if (offlineQueue.length === 0) return;

    isProcessingRef.current = true;
    setProcessStatus("processing");
    setLastError(null);

    const queue = [...offlineQueue];
    let hasError = false;

    for (const item of queue) {
      if (item.retries >= MAX_RETRIES) {
        logger.warn("useOfflineQueue: max retries exceeded, dropping item", {
          itemId: item.id,
          type: item.type,
          retries: item.retries,
        });
        dequeueOfflineAction(item.id);
        continue;
      }

      const delay = computeDelay(item.retries);
      if (item.retries > 0 && Date.now() - item.createdAt < delay) {
        continue;
      }

      try {
        switch (item.type) {
          case "recordWatch": {
            const payload = item.payload as { episodeId: string; seriesId: string; positionMs: number };
            const resolved = conflictResolver.resolve(
              item.id,
              "recordWatch",
              { ...payload, updatedAt: item.createdAt },
              { ...payload, updatedAt: item.createdAt },
            );
            await recordWatch(resolved.episodeId, resolved.seriesId, resolved.positionMs);
            break;
          }
          case "toggleLike": {
            const { episodeId } = item.payload as { episodeId: string };
            await toggleLike(episodeId);
            break;
          }
          case "submitRating": {
            const { seriesId, rating } = item.payload as { seriesId: string; rating: number };
            const resolved = conflictResolver.resolve(
              item.id,
              "submitRating",
              { seriesId, rating, updatedAt: item.createdAt },
              { seriesId, rating, updatedAt: item.createdAt },
            );
            await submitRating(resolved.seriesId, resolved.rating);
            break;
          }
          case "updateUser": {
            const userPayload = item.payload as Parameters<typeof updateUser>[0];
            await updateUser(userPayload);
            break;
          }
        }

        dequeueOfflineAction(item.id);
        logger.info("useOfflineQueue: item synced", { itemId: item.id, type: item.type });
      } catch (err) {
        hasError = true;
        const errorMsg = err instanceof Error ? err.message : String(err);
        setLastError(errorMsg);
        logger.warn("useOfflineQueue: item failed, will retry", {
          itemId: item.id,
          type: item.type,
          error: errorMsg,
          retries: item.retries + 1,
        });
        incrementRetry(item.id);
      }
    }

    setLastSyncedAt(Date.now());
    setProcessStatus(hasError ? "error" : "complete");
    isProcessingRef.current = false;
  }, [
    offlineQueue,
    isOffline,
    isAuthenticated,
    recordWatch,
    toggleLike,
    submitRating,
    updateUser,
    dequeueOfflineAction,
    incrementRetry,
    setLastSyncedAt,
    computeDelay,
  ]);

  useEffect(() => {
    if (!isOffline && offlineQueue.length > 0 && isAuthenticated) {
      syncEngine.enqueueSync(processQueue);
    }
  }, [isOffline, offlineQueue.length, isAuthenticated, processQueue]);

  useEffect(() => {
    const removeListener = syncEngine.addListener((_status, event) => {
      if (event.type === "reconnect") {
        void processQueue();
      }
    });
    return removeListener;
  }, [processQueue]);

  useEffect(() => {
    syncEngine.start();
    return () => syncEngine.stop();
  }, []);

  return {
    queueLength: offlineQueue.length,
    processQueue,
    processStatus,
    lastError,
    hasPendingItems: offlineQueue.length > 0,
  };
}
