/**
 * HOXBOX - Web Application Firewall Configuration
 * Cloudflare WAF Rules for Production Protection
 */

export interface WAFRule {
  id: string;
  name: string;
  description: string;
  action: 'block' | 'challenge' | 'log' | 'allow';
  expression: string;
  enabled: boolean;
}

// Cloudflare WAF Configuration
export const WAF_CONFIG = {
  // Rate Limiting
  rateLimiting: [
    {
      id: 'RATE-LIMIT-001',
      name: 'API Rate Limit',
      action: 'block' as const,
      expression: '(cf.threat_score > 2) and (http.request.uri.path matches "^/api/")',
      enabled: true,
    },
  ],

  // SQL Injection Protection
  sqlInjection: [
    {
      id: 'SQLI-001',
      name: 'SQL Injection Detection',
      action: 'block' as const,
      expression:
        '(lower(http.request.body) contains "select * from") or (lower(http.request.body) contains "union select")',
      enabled: true,
    },
  ],

  // XSS Protection
  xss: [
    {
      id: 'XSS-001',
      name: 'XSS Script Tags',
      action: 'block' as const,
      expression: '(lower(http.request.body) contains "<script")',
      enabled: true,
    },
  ],

  // DDoS Protection
  ddos: [
    {
      id: 'DDoS-001',
      name: 'Bot DDoS Protection',
      action: 'challenge' as const,
      expression: '(cf.threat_score > 10) or (not cf.bot_management.score)',
      enabled: true,
    },
  ],
};

// Security Headers
export const SECURITY_HEADERS = {
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'self'",
};
