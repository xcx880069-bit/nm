export type ConflictStrategy =
  | "last-write-wins"
  | "server-wins"
  | "client-wins"
  | "merge";

export interface ConflictRecord<T = unknown> {
  id: string;
  type: string;
  localValue: T;
  remoteValue: T;
  resolvedValue: T;
  strategy: ConflictStrategy;
  resolvedAt: number;
}

export interface ConflictResolutionConfig {
  defaultStrategy: ConflictStrategy;
  strategyByType?: Record<string, ConflictStrategy>;
}

const DEFAULT_CONFIG: ConflictResolutionConfig = {
  defaultStrategy: "last-write-wins",
  strategyByType: {
    recordWatch: "server-wins",
    toggleLike: "last-write-wins",
    submitRating: "last-write-wins",
    updateUser: "merge",
  },
};

interface TimestampedRecord {
  updatedAt?: number;
  createdAt?: number;
  timestamp?: number;
}

export class ConflictResolver {
  private config: ConflictResolutionConfig;
  private history: ConflictRecord[] = [];
  private readonly maxHistory = 100;

  constructor(config?: Partial<ConflictResolutionConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  resolve<T extends TimestampedRecord>(
    id: string,
    type: string,
    local: T,
    remote: T,
  ): T {
    const strategy = this.config.strategyByType?.[type] ?? this.config.defaultStrategy;
    let resolved: T;

    switch (strategy) {
      case "last-write-wins":
        resolved = this.resolveLastWriteWins(local, remote);
        break;
      case "server-wins":
        resolved = remote;
        break;
      case "client-wins":
        resolved = local;
        break;
      case "merge":
        resolved = this.resolveMerge(local, remote);
        break;
      default:
        resolved = remote;
    }

    this.recordResolution({ id, type, localValue: local, remoteValue: remote, resolvedValue: resolved, strategy, resolvedAt: Date.now() });
    return resolved;
  }

  private resolveLastWriteWins<T extends TimestampedRecord>(local: T, remote: T): T {
    const localTs = local.updatedAt ?? local.timestamp ?? local.createdAt ?? 0;
    const remoteTs = remote.updatedAt ?? remote.timestamp ?? remote.createdAt ?? 0;
    return localTs >= remoteTs ? local : remote;
  }

  private resolveMerge<T extends TimestampedRecord>(local: T, remote: T): T {
    if (typeof local !== "object" || typeof remote !== "object") {
      return this.resolveLastWriteWins(local, remote);
    }
    const merged: Record<string, unknown> = { ...remote as Record<string, unknown> };
    const localRecord = local as Record<string, unknown>;
    const remoteRecord = remote as Record<string, unknown>;

    for (const key of Object.keys(localRecord)) {
      if (!(key in remoteRecord) || localRecord[key] !== undefined) {
        merged[key] = localRecord[key];
      }
    }

    return merged as T;
  }

  private recordResolution(record: ConflictRecord): void {
    this.history.push(record);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  getHistory(): ConflictRecord[] {
    return [...this.history];
  }

  clearHistory(): void {
    this.history = [];
  }
}

export const conflictResolver = new ConflictResolver();
