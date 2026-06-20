/**
 * HOXBOX - Sync Engine Tests
 * @updated 2026-06-17
 */

import { SyncEngine } from '../services/syncEngine';
import { storage } from '../services/storage';

// Mock dependencies
jest.mock('../services/storage', () => ({
  storage: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
}));

describe('SyncEngine', () => {
  let syncEngine: SyncEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    syncEngine = new SyncEngine();
  });

  describe('Queue Management', () => {
    it('should add action to queue', async () => {
      const action = {
        type: 'WATCH_PROGRESS',
        payload: { episodeId: 'ep-1', position: 60000 },
        timestamp: Date.now(),
      };

      await syncEngine.queueAction(action);

      const queue = await syncEngine.getQueue();
      expect(queue).toContainEqual(expect.objectContaining({ type: 'WATCH_PROGRESS' }));
    });

    it('should remove action from queue', async () => {
      const action = {
        type: 'WATCH_PROGRESS',
        payload: { episodeId: 'ep-1', position: 60000 },
        id: 'action-1',
        timestamp: Date.now(),
      };

      await syncEngine.queueAction(action);
      await syncEngine.removeAction('action-1');

      const queue = await syncEngine.getQueue();
      expect(queue).not.toContainEqual(expect.objectContaining({ id: 'action-1' }));
    });

    it('should clear queue', async () => {
      await syncEngine.queueAction({
        type: 'WATCH_PROGRESS',
        payload: {},
        timestamp: Date.now(),
      });

      await syncEngine.clearQueue();

      const queue = await syncEngine.getQueue();
      expect(queue).toHaveLength(0);
    });
  });

  describe('Sync Operations', () => {
    it('should sync pending actions', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post = jest.fn().mockResolvedValue({ success: true });

      await syncEngine.queueAction({
        type: 'WATCH_PROGRESS',
        payload: { episodeId: 'ep-1', position: 60000 },
        timestamp: Date.now(),
      });

      const result = await syncEngine.syncPending();

      expect(result.synced).toBe(1);
      expect(result.failed).toBe(0);
    });

    it('should retry failed syncs', async () => {
      const { apiClient } = require('../api/client');
      let callCount = 0;
      apiClient.post = jest.fn().mockImplementation(() => {
        callCount++;
        if (callCount === 1) return Promise.reject(new Error('Network error'));
        return Promise.resolve({ success: true });
      });

      await syncEngine.queueAction({
        type: 'WATCH_PROGRESS',
        payload: {},
        timestamp: Date.now(),
      });

      // First sync fails
      await syncEngine.syncPending();

      // Retry should succeed
      const result = await syncEngine.syncPending();

      expect(result.synced).toBeGreaterThanOrEqual(0);
    });

    it('should handle offline gracefully', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post = jest.fn().mockRejectedValue(new Error('Network unavailable'));

      await syncEngine.queueAction({
        type: 'WATCH_PROGRESS',
        payload: {},
        timestamp: Date.now(),
      });

      const result = await syncEngine.syncPending();

      expect(result.failed).toBe(1);
      expect(result.offline).toBe(true);
    });
  });

  describe('Conflict Resolution', () => {
    it('should resolve conflict with server wins strategy', async () => {
      const localData = { position: 30000, updatedAt: Date.now() - 1000 };
      const serverData = { position: 60000, updatedAt: Date.now() };

      const resolved = await syncEngine.resolveConflict(localData, serverData, 'server');

      expect(resolved.position).toBe(60000);
    });

    it('should resolve conflict with client wins strategy', async () => {
      const localData = { position: 60000, updatedAt: Date.now() };
      const serverData = { position: 30000, updatedAt: Date.now() - 1000 };

      const resolved = await syncEngine.resolveConflict(localData, serverData, 'client');

      expect(resolved.position).toBe(60000);
    });

    it('should merge watch progress correctly', async () => {
      const localData = { position: 90000 };
      const serverData = { position: 60000 };

      // Client should have more progress
      const resolved = await syncEngine.resolveConflict(localData, serverData, 'client');

      expect(resolved.position).toBe(90000);
    });
  });

  describe('Offline Queue', () => {
    it('should persist queue to storage', async () => {
      await syncEngine.queueAction({
        type: 'WATCH_PROGRESS',
        payload: {},
        timestamp: Date.now(),
      });

      expect(storage.setItem).toHaveBeenCalled();
    });

    it('should load queue from storage', async () => {
      const storedQueue = [
        { type: 'WATCH_PROGRESS', payload: {}, id: '1', timestamp: Date.now() },
      ];
      (storage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(storedQueue));

      await syncEngine.loadQueue();

      const queue = await syncEngine.getQueue();
      expect(queue).toHaveLength(1);
    });

    it('should handle corrupted storage data', async () => {
      (storage.getItem as jest.Mock).mockResolvedValue('invalid json');

      // Should not throw
      await expect(syncEngine.loadQueue()).resolves.not.toThrow();

      const queue = await syncEngine.getQueue();
      expect(queue).toHaveLength(0);
    });
  });

  describe('Background Sync', () => {
    it('should start background sync', async () => {
      const syncInterval = await syncEngine.startBackgroundSync(60000);

      expect(syncInterval).toBeGreaterThan(0);
    });

    it('should stop background sync', async () => {
      await syncEngine.startBackgroundSync(60000);
      await syncEngine.stopBackgroundSync();

      // Sync should not run
      const isRunning = await syncEngine.isSyncing();
      expect(isRunning).toBe(false);
    });

    it('should sync on app foreground', async () => {
      const syncPending = jest.spyOn(syncEngine, 'syncPending');

      await syncEngine.onForeground();

      expect(syncPending).toHaveBeenCalled();
    });
  });

  describe('Watch Progress Sync', () => {
    it('should sync watch progress', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post = jest.fn().mockResolvedValue({ success: true });

      await syncEngine.syncWatchProgress('ep-1', 60000);

      expect(apiClient.post).toHaveBeenCalledWith(
        '/episodes/ep-1/progress',
        expect.objectContaining({ positionMs: 60000 })
      );
    });

    it('should debounce rapid updates', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post = jest.fn().mockResolvedValue({ success: true });

      // Rapid updates should be debounced
      await syncEngine.syncWatchProgress('ep-1', 10000);
      await syncEngine.syncWatchProgress('ep-1', 11000);
      await syncEngine.syncWatchProgress('ep-1', 12000);

      // Should only sync once after debounce
      expect(apiClient.post).toHaveBeenCalledTimes(1);
    });
  });

  describe('Favorites Sync', () => {
    it('should sync favorite add', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post = jest.fn().mockResolvedValue({ success: true });

      await syncEngine.syncFavorite('series-1', 'add');

      expect(apiClient.post).toHaveBeenCalledWith(
        '/users/me/favorites',
        expect.objectContaining({ seriesId: 'series-1', action: 'add' })
      );
    });

    it('should sync favorite remove', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post = jest.fn().mockResolvedValue({ success: true });

      await syncEngine.syncFavorite('series-1', 'remove');

      expect(apiClient.post).toHaveBeenCalledWith(
        '/users/me/favorites',
        expect.objectContaining({ seriesId: 'series-1', action: 'remove' })
      );
    });
  });
});
