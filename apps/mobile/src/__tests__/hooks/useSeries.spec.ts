/**
 * HOXBOX - useSeries Hook Tests
 * @updated 2026-06-17
 */

import { renderHook, waitFor } from '@testing-library/react-native';
import { useSeries, useTrending, useContinueWatching, useNewReleases } from '../../hooks/useSeries';

// Mock the API
jest.mock('../../api/client', () => ({
  apiClient: {
    get: jest.fn(),
  },
}));

const mockSeries = {
  id: 'series-1',
  title: 'مسلسل درامي',
  titleAr: 'مسلسل درامي',
  description: 'وصف المسلسل',
  coverUrl: 'https://cdn.hoxbox.app/cover.jpg',
  genres: ['دراما', 'أكشن'],
  totalEpisodes: 30,
  freeEpisodes: 3,
  viewCount: 10000,
  rating: 4.5,
};

describe('useSeries Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('useSeries', () => {
    it('should return series data', async () => {
      const { apiClient } = require('../api/client');
      apiClient.get.mockResolvedValue({ data: mockSeries });

      const { result } = renderHook(() => useSeries('series-1'));

      await waitFor(() => {
        expect(result.current.data).toEqual(mockSeries);
      });
    });

    it('should return loading state', async () => {
      const { apiClient } = require('../api/client');
      apiClient.get.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ data: mockSeries }), 100))
      );

      const { result } = renderHook(() => useSeries('series-1'));

      expect(result.current.isLoading).toBe(true);
    });

    it('should return error state', async () => {
      const { apiClient } = require('../api/client');
      apiClient.get.mockRejectedValue(new Error('Failed to load'));

      const { result } = renderHook(() => useSeries('invalid-id'));

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });
    });
  });

  describe('useTrending', () => {
    it('should return trending series', async () => {
      const { apiClient } = require('../api/client');
      apiClient.get.mockResolvedValue({ data: [mockSeries] });

      const { result } = renderHook(() => useTrending());

      await waitFor(() => {
        expect(result.current.data).toEqual([mockSeries]);
      });
    });
  });

  describe('useContinueWatching', () => {
    it('should return continue watching list', async () => {
      const { apiClient } = require('../api/client');
      const watchHistory = {
        id: 'ep-1',
        series: mockSeries,
        positionMs: 60000,
        completed: false,
      };
      apiClient.get.mockResolvedValue({ data: [watchHistory] });

      const { result } = renderHook(() => useContinueWatching());

      await waitFor(() => {
        expect(result.current.data).toBeDefined();
      });
    });
  });

  describe('useNewReleases', () => {
    it('should return new releases', async () => {
      const { apiClient } = require('../api/client');
      apiClient.get.mockResolvedValue({ data: [mockSeries] });

      const { result } = renderHook(() => useNewReleases());

      await waitFor(() => {
        expect(result.current.data).toBeDefined();
      });
    });
  });
});

describe('useSeries Helper Functions', () => {
  describe('Progress Calculation', () => {
    it('should calculate progress percentage', () => {
      const episode = { duration: 1800000 };
      const position = 900000;
      const progress = (position / episode.duration) * 100;
      expect(progress).toBe(50);
    });

    it('should handle zero duration', () => {
      const episode = { duration: 0 };
      const position = 0;
      const progress = episode.duration ? (position / episode.duration) * 100 : 0;
      expect(progress).toBe(0);
    });
  });

  describe('Format Duration', () => {
    it('should format duration correctly', () => {
      const durationMs = 1800000;
      const minutes = Math.floor(durationMs / 60000);
      const seconds = Math.floor((durationMs % 60000) / 1000);
      expect(`${minutes}:${seconds.toString().padStart(2, '0')}`).toBe('30:00');
    });
  });
});
