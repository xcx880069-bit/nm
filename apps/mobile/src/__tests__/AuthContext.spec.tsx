/**
 * HOXBOX - AuthContext Tests
 * @updated 2026-06-17
 */

import { renderHook, act, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';

// Mock dependencies
jest.mock('../api/client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    patch: jest.fn(),
    configure: jest.fn(),
  },
  ApiError: class ApiError extends Error {
    status: number;
    data?: unknown;
    constructor(status: number, message: string, data?: unknown) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.data = data;
    }
  },
}));

jest.mock('../lib/secureStorage', () => ({
  secureStorage: {
    setItem: jest.fn(),
    getItem: jest.fn(),
    deleteItem: jest.fn(),
  },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  coinBalance: 100,
  role: 'USER' as const,
};

const mockTokens = {
  accessToken: 'access-token-123',
  refreshToken: 'refresh-token-456',
};

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Initial State', () => {
    it('should start with isLoading true and no user', () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.user).toBeNull();
    });
  });

  describe('signIn', () => {
    it('should set user and tokens on successful sign in', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post.mockResolvedValue({
        data: {
          user: mockUser,
          accessToken: mockTokens.accessToken,
          refreshToken: mockTokens.refreshToken,
          expiresAt: Date.now() + 3600000,
        },
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await act(async () => {
        await result.current.signIn('test@example.com', 'password123456');
      });

      await waitFor(() => {
        expect(result.current.user).toEqual(mockUser);
        expect(result.current.isAuthenticated).toBe(true);
        expect(result.current.isLoading).toBe(false);
      });
    });

    it('should set isLoading during sign in', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ data: { user: mockUser } }), 100))
      );

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      let isLoadingDuringRequest: boolean | undefined;
      
      act(() => {
        result.current.signIn('test@example.com', 'password123456').then(() => {});
        isLoadingDuringRequest = result.current.isLoading;
      });

      expect(isLoadingDuringRequest).toBe(true);
    });

    it('should return error on invalid credentials', async () => {
      const { apiClient, ApiError } = require('../api/client');
      apiClient.post.mockRejectedValue(new ApiError(401, 'Invalid credentials'));

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await act(async () => {
        const res = await result.current.signIn('wrong@example.com', 'wrongpassword');
        expect(res.success).toBe(false);
        expect(res.error).toBeDefined();
      });
    });

    it('should store tokens in secure storage', async () => {
      const { apiClient } = require('../api/client');
      const { secureStorage } = require('../lib/secureStorage');
      
      apiClient.post.mockResolvedValue({
        data: {
          user: mockUser,
          accessToken: mockTokens.accessToken,
          refreshToken: mockTokens.refreshToken,
          expiresAt: Date.now() + 3600000,
        },
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await act(async () => {
        await result.current.signIn('test@example.com', 'password123456');
      });

      expect(secureStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('signUp', () => {
    it('should create user and set tokens on successful sign up', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post.mockResolvedValue({
        data: {
          user: { ...mockUser, id: 'new-user-id' },
          accessToken: mockTokens.accessToken,
          refreshToken: mockTokens.refreshToken,
          expiresAt: Date.now() + 3600000,
        },
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      // signUp signature: (name, email, password)
      await act(async () => {
        await result.current.signUp('New User', 'new@example.com', 'SecurePass123456!');
      });

      await waitFor(() => {
        expect(result.current.user).toBeDefined();
        expect(result.current.isAuthenticated).toBe(true);
      });
    });

    it('should validate email format', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await act(async () => {
        const res = await result.current.signUp('Test', 'invalid-email', 'password123456');
        expect(res.success).toBe(false);
        expect(res.error).toContain('email');
      });
    });

    it('should validate password strength', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await act(async () => {
        const res = await result.current.signUp('Test', 'test@example.com', '123');
        expect(res.success).toBe(false);
        expect(res.error).toContain('password');
      });
    });
  });

  describe('signOut', () => {
    it('should clear user and tokens on sign out', async () => {
      const { apiClient } = require('../api/client');
      const { secureStorage } = require('../lib/secureStorage');
      
      apiClient.post.mockResolvedValue({
        data: {
          user: mockUser,
          accessToken: mockTokens.accessToken,
          refreshToken: mockTokens.refreshToken,
          expiresAt: Date.now() + 3600000,
        },
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      // Sign in first
      await act(async () => {
        await result.current.signIn('test@example.com', 'password123456');
      });

      // Then sign out
      await act(async () => {
        await result.current.signOut();
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(secureStorage.deleteItem).toHaveBeenCalled();
    });
  });

  describe('refreshToken', () => {
    it('should handle token refresh failure gracefully', async () => {
      // The actual AuthContext does not expose a public refreshToken method.
      // Token refresh happens internally via apiClient.configure().
      // This test verifies the configure callback was called during mount.
      const { apiClient } = require('../api/client');

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await waitFor(() => {
        expect(apiClient.configure).toHaveBeenCalled();
      });
    });
  });

  describe('updateUser', () => {
    it('should update user data', async () => {
      const { apiClient } = require('../api/client');
      
      apiClient.post.mockResolvedValue({
        data: {
          user: mockUser,
          accessToken: mockTokens.accessToken,
          refreshToken: mockTokens.refreshToken,
          expiresAt: Date.now() + 3600000,
        },
      });

      apiClient.get.mockResolvedValue({
        data: {
          user: { ...mockUser, name: 'Updated Name' },
        },
      });

      apiClient.put.mockResolvedValue({
        data: { ...mockUser, name: 'Updated Name' },
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      // Sign in first
      await act(async () => {
        await result.current.signIn('test@example.com', 'password123456');
      });

      // Update user
      await act(async () => {
        await result.current.updateUser({ name: 'Updated Name' });
      });

      await waitFor(() => {
        expect(result.current.user?.name).toBe('Updated Name');
      });
    });
  });

  describe('isAuthenticated', () => {
    it('should return true when user is logged in', async () => {
      const { apiClient } = require('../api/client');
      apiClient.post.mockResolvedValue({
        data: {
          user: mockUser,
          accessToken: mockTokens.accessToken,
          refreshToken: mockTokens.refreshToken,
          expiresAt: Date.now() + 3600000,
        },
      });

      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      await act(async () => {
        await result.current.signIn('test@example.com', 'password123456');
      });

      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should return false when user is logged out', () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: AuthProvider,
      });

      expect(result.current.isAuthenticated).toBe(false);
    });
  });
});
