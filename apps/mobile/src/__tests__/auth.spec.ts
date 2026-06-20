import { tokenManager } from '../features/auth/tokenManager';

jest.mock('@lib/secureStorage', () => ({
  secureStorage: {
    setItem: jest.fn().mockResolvedValue(undefined),
    getItem: jest.fn().mockResolvedValue(null),
    deleteItem: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('tokenManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stores and retrieves access token', async () => {
    const { secureStorage } = require('@lib/secureStorage');
    secureStorage.getItem.mockResolvedValue('token-123');

    await tokenManager.saveTokens({
      accessToken: 'token-123',
      refreshToken: 'refresh-123',
      expiresAt: Date.now() + 60_000,
      userId: 'user-1',
    });

    const token = await tokenManager.getAccessToken();
    expect(secureStorage.setItem).toHaveBeenCalled();
    expect(token).toBe('token-123');
  });

  it('clears tokens on sign out', async () => {
    const { secureStorage } = require('@lib/secureStorage');
    await tokenManager.clearTokens();
    expect(secureStorage.deleteItem).toHaveBeenCalled();
  });
});

describe('BiometricService', () => {
  beforeEach(() => {
    jest.mock('expo-local-authentication', () => ({
      hasHardwareAsync: jest.fn().mockResolvedValue(true),
      isEnrolledAsync: jest.fn().mockResolvedValue(true),
      authenticateAsync: jest.fn(),
    }));
  });

  it('can be imported', () => {
    const { BiometricService } = require('../features/auth/BiometricService');
    expect(BiometricService).toBeDefined();
  });
});
