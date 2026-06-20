/**
 * HOXBOX - Load Tests
 * k6 Load Testing Scripts for Performance Validation
 */

// Auth Load Test
export const authLoadTest = `
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 100 },
    { duration: '1m', target: 500 },
    { duration: '30s', target: 1000 },
    { duration: '1m', target: 1000 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const res = http.post(
    'https://api.hoxbox.app/auth/login',
    JSON.stringify({
      email: 'user' + Math.floor(Math.random() * 10000) + '@test.com',
      password: 'TestPass123!',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  check(res, {
    'login status 200': (r) => r.status === 200,
    'has access token': (r) => r.json('accessToken') !== undefined,
  });
  
  sleep(1);
}
`;

// Payment Load Test
export const paymentLoadTest = `
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '1m', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.02'],
  },
};

export default function () {
  const res = http.post(
    'https://api.hoxbox.app/coins/purchase',
    JSON.stringify({
      packageId: 'starter',
      receipt: 'test_receipt_' + Date.now(),
      idempotencyKey: Math.random().toString(36).substring(7),
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  check(res, {
    'payment processed': (r) => r.status === 200 || r.status === 409,
    'no server error': (r) => r.status < 500,
  });
}
`;

// Search Load Test
export const searchLoadTest = `
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 200 },
    { duration: '2m', target: 500 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const SEARCH_TERMS = ['action', 'comedy', 'drama', 'horror', 'sci-fi'];

export default function () {
  const term = SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
  
  const res = http.get(
    'https://api.hoxbox.app/search?q=' + term + '&page=1&limit=20'
  );
  
  check(res, {
    'search 200': (r) => r.status === 200,
    'has results': (r) => r.json('items') !== undefined,
  });
}
`;

// VPN Detection Load Test
export const vpnDetectionLoadTest = `
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 1000 },
    { duration: '2m', target: 1000 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(99)<200'],
  },
};

export default function () {
  const ip = Math.floor(Math.random() * 255) + '.' + 
              Math.floor(Math.random() * 255) + '.' + 
              Math.floor(Math.random() * 255) + '.' + 
              Math.floor(Math.random() * 255);
  
  const res = http.post(
    'https://api.hoxbox.app/fraud/check-vpn',
    JSON.stringify({ ipAddress: ip }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  check(res, {
    'vpn check 200': (r) => r.status === 200,
    'has vpn result': (r) => r.json('isVpn') !== undefined,
  });
}
`;
