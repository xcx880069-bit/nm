import { AppState, Platform } from "react-native";
import { logger } from "@monitoring/logger";

export type SyncStatus = "idle" | "syncing" | "error" | "success";

export interface SyncEngineConfig {
  retryDelayMs: number;
  maxRetries: number;
  backoffMultiplier: number;
  heartbeatIntervalMs: number;
  probeUrl: string;
  probeTimeoutMs: number;
}

export interface SyncEvent {
  type: "sync_start" | "sync_complete" | "sync_error" | "reconnect";
  timestamp: number;
  itemsProcessed?: number;
  error?: string;
}

type SyncListener = (status: SyncStatus, event: SyncEvent) => void;

const DEFAULT_CONFIG: SyncEngineConfig = {
  retryDelayMs: 3_000,
  maxRetries: 5,
  backoffMultiplier: 1.5,
  heartbeatIntervalMs: 30_000,
  probeUrl: "https://api.ipify.org?format=json",
  probeTimeoutMs: 4_000,
};

export class SyncEngine {
  private config: SyncEngineConfig;
  private status: SyncStatus = "idle";
  private listeners: Set<SyncListener> = new Set();
  private retryCount = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setTimeout> | null = null;
  private appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;
  private onlineHandler: (() => void) | null = null;
  private offlineHandler: (() => void) | null = null;
  private isConnected = true;
  private syncQueue: Array<() => Promise<void>> = [];
  private isSyncing = false;

  constructor(config?: Partial<SyncEngineConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  start(): void {
    this.setupConnectivityListener();
    this.startHeartbeat();
    this.probe();
    logger.info("SyncEngine started");
  }

  stop(): void {
    this.appStateSubscription?.remove();
    this.appStateSubscription = null;

    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (this.onlineHandler) window.removeEventListener("online", this.onlineHandler);
      if (this.offlineHandler) window.removeEventListener("offline", this.offlineHandler);
    }

    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
    if (this.heartbeatTimer) { clearTimeout(this.heartbeatTimer); this.heartbeatTimer = null; }

    this.status = "idle";
    logger.info("SyncEngine stopped");
  }

  addListener(listener: SyncListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  enqueueSync(task: () => Promise<void>): void {
    this.syncQueue.push(task);
    if (this.isConnected && !this.isSyncing) {
      void this.processSyncQueue();
    }
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  private probe(): void {
    fetch(this.config.probeUrl, {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(this.config.probeTimeoutMs),
    })
      .then(() => this.onConnectivityChange(true))
      .catch(() => this.onConnectivityChange(false));
  }

  private onConnectivityChange(connected: boolean): void {
    const wasConnected = this.isConnected;
    this.isConnected = connected;

    if (!wasConnected && connected) {
      logger.info("SyncEngine: network reconnected, triggering sync");
      this.emit("reconnect", { type: "reconnect", timestamp: Date.now() });
      this.retryCount = 0;
      void this.processSyncQueue();
    }
  }

  private setupConnectivityListener(): void {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      this.onlineHandler = () => this.onConnectivityChange(true);
      this.offlineHandler = () => this.onConnectivityChange(false);
      window.addEventListener("online", this.onlineHandler);
      window.addEventListener("offline", this.offlineHandler);
    } else {
      this.appStateSubscription = AppState.addEventListener("change", (state) => {
        if (state === "active") this.probe();
      });
    }
  }

  private startHeartbeat(): void {
    const tick = () => {
      if (this.isConnected && this.syncQueue.length > 0) {
        void this.processSyncQueue();
      } else {
        this.probe();
      }
      this.heartbeatTimer = setTimeout(tick, this.config.heartbeatIntervalMs);
    };
    this.heartbeatTimer = setTimeout(tick, this.config.heartbeatIntervalMs);
  }

  private async processSyncQueue(): Promise<void> {
    if (this.isSyncing || !this.isConnected || this.syncQueue.length === 0) return;

    this.isSyncing = true;
    this.setStatus("syncing");
    this.emit("sync_start", { type: "sync_start", timestamp: Date.now() });

    let processed = 0;

    try {
      while (this.syncQueue.length > 0) {
        const task = this.syncQueue.shift();
        if (task) {
          await task();
          processed++;
        }
      }

      this.retryCount = 0;
      this.setStatus("success");
      this.emit("sync_complete", {
        type: "sync_complete",
        timestamp: Date.now(),
        itemsProcessed: processed,
      });
      logger.info("SyncEngine: sync complete", { processed });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.warn("SyncEngine: sync failed", { error: errorMessage });
      this.setStatus("error");
      this.emit("sync_error", {
        type: "sync_error",
        timestamp: Date.now(),
        error: errorMessage,
        itemsProcessed: processed,
      });
      this.scheduleRetry();
    } finally {
      this.isSyncing = false;
    }
  }

  private scheduleRetry(): void {
    if (this.retryCount >= this.config.maxRetries) {
      logger.error("SyncEngine: max retries reached");
      return;
    }

    const delay =
      this.config.retryDelayMs *
      Math.pow(this.config.backoffMultiplier, this.retryCount);

    this.retryCount++;

    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => {
      void this.processSyncQueue();
    }, delay);
  }

  private setStatus(status: SyncStatus): void {
    this.status = status;
  }

  private emit(type: SyncEvent["type"], event: SyncEvent): void {
    this.listeners.forEach((listener) => listener(this.status, event));
  }
}

export const syncEngine = new SyncEngine();
