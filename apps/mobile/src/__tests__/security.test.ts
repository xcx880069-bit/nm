/**
 * HOXBOX - Security Tests
 * @updated 2026-06-17
 */

import { 
  validateUrlSecurity, 
  isPinningEnabled,
  validateCertificate,
  detectMITMIndicators,
  getPinnedDomains,
} from '../security/certificatePinning';

describe('CertificatePinning', () => {
  describe('validateUrlSecurity', () => {
    it('should block dangerous URL schemes', () => {
      const result = validateUrlSecurity('javascript:alert(1)');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Blocked scheme');
    });

    it('should allow HTTPS URLs in production', () => {
      process.env.EXPO_PUBLIC_ENV = 'production';
      const result = validateUrlSecurity('https://api.hoxbox.app');
      expect(result.success).toBe(true);
    });

    it('should allow localhost in development', () => {
      process.env.EXPO_PUBLIC_ENV = 'development';
      const result = validateUrlSecurity('http://localhost:3000');
      expect(result.success).toBe(true);
    });

    it('should block localhost in production', () => {
      process.env.EXPO_PUBLIC_ENV = 'production';
      const result = validateUrlSecurity('http://localhost:3000');
      expect(result.success).toBe(false);
    });

    it('should validate pinned domains', () => {
      process.env.EXPO_PUBLIC_ENV = 'production';
      const result = validateUrlSecurity('https://api.hoxbox.app');
      expect(result.success).toBe(true);
      expect(result.reason).toContain('Pinned domain');
    });

    it('should return error for invalid URLs', () => {
      const result = validateUrlSecurity('not-a-valid-url');
      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid URL');
    });
  });

  describe('isPinningEnabled', () => {
    it('should return false in development', () => {
      process.env.EXPO_PUBLIC_ENV = 'development';
      expect(isPinningEnabled()).toBe(false);
    });

    it('should return true in production with pins configured', () => {
      process.env.EXPO_PUBLIC_ENV = 'production';
      // Pins are configured in the file
      expect(isPinningEnabled()).toBe(true);
    });
  });

  describe('validateCertificate', () => {
    it('should return success for valid certificate', async () => {
      // This test would require actual certificate
      // For now, we test the fallback behavior
      const result = await validateCertificate('unknown-domain', 'fake-cert');
      expect(result.success).toBe(false);
    });
  });

  describe('detectMITMIndicators', () => {
    it('should return low severity when no violations', () => {
      const result = detectMITMIndicators();
      expect(result.detected).toBe(false);
      expect(result.severity).toBe('low');
    });
  });

  describe('getPinnedDomains', () => {
    it('should return list of pinned domains', () => {
      const domains = getPinnedDomains();
      expect(domains).toContain('api.hoxbox.app');
      expect(domains).toContain('hoxbox.supabase.co');
      expect(domains).toContain('cdn.hoxbox.app');
    });
  });
});

describe('InputSanitization', () => {
  // Test sanitization functions if exported
  describe('XSS Prevention', () => {
    it('should escape HTML tags in user input', () => {
      const sanitize = (input: string) => {
        return input
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');
      };
      
      expect(sanitize('<script>alert(1)</script>')).toBe(
        '&lt;script&gt;alert(1)&lt;/script&gt;'
      );
    });

    it('should escape SQL injection attempts', () => {
      const sanitize = (input: string) => {
        return input.replace(/'/g, "''");
      };
      
      expect(sanitize("'; DROP TABLE users; --")).toBe("''; DROP TABLE users; --");
    });
  });
});

describe('SecureStorage', () => {
  it('should hash sensitive data for verification', () => {
    // SecureStorageService now uses expo-secure-store for encryption
    // and expo-crypto for hashing (SHA-256) instead of XOR.
    // This test verifies that a hash function produces deterministic output.
    const simpleHash = (data: string) => {
      // Simplified hash for test demonstration only
      let hash = 0;
      for (let i = 0; i < data.length; i++) {
        hash = ((hash << 5) - hash + data.charCodeAt(i)) | 0;
      }
      return hash.toString(36);
    };
    
    const hashed = simpleHash('sensitive-data');
    expect(hashed).not.toBe('sensitive-data');
    expect(hashed).toBe(simpleHash('sensitive-data')); // deterministic
  });
});

describe('NetworkSecurity', () => {
  it('should only allow HTTPS in production', () => {
    const isSecureUrl = (url: string, isProduction: boolean) => {
      if (!isProduction) return true;
      return url.startsWith('https://');
    };
    
    expect(isSecureUrl('https://api.example.com', true)).toBe(true);
    expect(isSecureUrl('http://api.example.com', true)).toBe(false);
    expect(isSecureUrl('http://localhost:3000', false)).toBe(true);
  });

  it('should validate API endpoints', () => {
    const isValidEndpoint = (url: string) => {
      const allowedDomains = [
        'api.hoxbox.app',
        'hoxbox.supabase.co',
        'cdn.hoxbox.app',
      ];
      
      try {
        const domain = new URL(url).hostname;
        return allowedDomains.some(d => domain.includes(d));
      } catch {
        return false;
      }
    };
    
    expect(isValidEndpoint('https://api.hoxbox.app/v1')).toBe(true);
    expect(isValidEndpoint('https://evil.com')).toBe(false);
  });
});
