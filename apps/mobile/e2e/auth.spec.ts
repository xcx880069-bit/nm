/**
 * HOXBOX - E2E Tests - Auth Flow
 * @updated 2026-06-17
 */

import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test.describe('Sign In', () => {
    test('should display sign in form', async ({ page }) => {
      // Navigate to sign in
      await page.goto('/sign-in');
      
      // Check form elements
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.getByRole('button', { name: /sign in|تسجيل الدخول/i })).toBeVisible();
    });

    test('should validate email format', async ({ page }) => {
      await page.goto('/sign-in');
      
      // Enter invalid email
      await page.fill('input[type="email"]', 'invalid-email');
      await page.fill('input[type="password"]', 'password123');
      
      // Try to submit
      await page.click('button[type="submit"]');
      
      // Should show validation error
      await expect(page.locator('text=/email|بريد/i')).toBeVisible();
    });

    test('should show error for wrong credentials', async ({ page }) => {
      await page.goto('/sign-in');
      
      // Enter wrong credentials
      await page.fill('input[type="email"]', 'wrong@example.com');
      await page.fill('input[type="password"]', 'wrongpassword');
      
      // Submit
      await page.click('button[type="submit"]');
      
      // Should show error message
      await expect(page.locator('text=/invalid|خطأ|failed/i')).toBeVisible({ timeout: 10000 });
    });

    test('should navigate to forgot password', async ({ page }) => {
      await page.goto('/sign-in');
      
      // Click forgot password link
      await page.click('text=/forgot|نسيت/i');
      
      // Should navigate to forgot password page
      await expect(page).toHaveURL(/\/forgot-password/);
    });

    test('should navigate to sign up', async ({ page }) => {
      await page.goto('/sign-in');
      
      // Click sign up link
      await page.click('text=/sign up|إنشاء حساب/i');
      
      // Should navigate to sign up page
      await expect(page).toHaveURL(/\/sign-up/);
    });

    test('should successfully sign in with valid credentials', async ({ page }) => {
      await page.goto('/sign-in');
      
      // Enter valid credentials (use test account)
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', 'TestPassword123!');
      
      // Submit
      await page.click('button[type="submit"]');
      
      // Should redirect to home
      await expect(page).toHaveURL(/\/(tabs)?\/index/, { timeout: 15000 });
    });
  });

  test.describe('Sign Up', () => {
    test('should display sign up form', async ({ page }) => {
      await page.goto('/sign-up');
      
      // Check form elements
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.getByRole('button', { name: /sign up|إنشاء/i })).toBeVisible();
    });

    test('should validate password strength', async ({ page }) => {
      await page.goto('/sign-up');
      
      // Enter weak password
      await page.fill('input[name="name"]', 'Test User');
      await page.fill('input[type="email"]', 'test@example.com');
      await page.fill('input[type="password"]', '123');
      
      // Submit
      await page.click('button[type="submit"]');
      
      // Should show password strength error
      await expect(page.locator('text=/password|كلمة المرور|قوية/i')).toBeVisible();
    });

    test('should navigate to sign in', async ({ page }) => {
      await page.goto('/sign-up');
      
      // Click sign in link
      await page.click('text=/sign in|تسجيل الدخول/i');
      
      // Should navigate to sign in page
      await expect(page).toHaveURL(/\/sign-in/);
    });

    test('should successfully create account', async ({ page }) => {
      await page.goto('/sign-up');
      
      // Fill form
      await page.fill('input[name="name"]', 'New User');
      await page.fill('input[type="email"]', `newuser${Date.now()}@example.com`);
      await page.fill('input[type="password"]', 'SecurePassword123!');
      await page.fill('input[name="confirmPassword"]', 'SecurePassword123!');
      
      // Accept terms
      await page.click('input[type="checkbox"]');
      
      // Submit
      await page.click('button[type="submit"]');
      
      // Should navigate to OTP verification
      await expect(page).toHaveURL(/\/verify-otp/, { timeout: 15000 });
    });
  });

  test.describe('OTP Verification', () => {
    test('should display OTP input', async ({ page }) => {
      await page.goto('/verify-otp');
      
      // Check for OTP input
      await expect(page.locator('input[maxlength="1"]').first()).toBeVisible();
    });

    test('should validate 6-digit OTP', async ({ page }) => {
      await page.goto('/verify-otp');
      
      // Enter incomplete OTP
      await page.locator('input[maxlength="1"]').first().fill('1');
      await page.locator('input[maxlength="1"]').nth(1).fill('2');
      
      // Submit
      await page.click('button[type="submit"]');
      
      // Should show error
      await expect(page.locator('text=/6|رمز/i')).toBeVisible();
    });
  });

  test.describe('Forgot Password', () => {
    test('should display email input', async ({ page }) => {
      await page.goto('/forgot-password');
      
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.getByRole('button', { name: /send|إرسال/i })).toBeVisible();
    });

    test('should send reset email', async ({ page }) => {
      await page.goto('/forgot-password');
      
      // Enter email
      await page.fill('input[type="email"]', 'test@example.com');
      
      // Submit
      await page.click('button[type="submit"]');
      
      // Should show success message
      await expect(page.locator('text=/email|بريد|تم الإرسال/i')).toBeVisible({ timeout: 10000 });
    });
  });
});

test.describe('Home Screen', () => {
  test('should display hero banners', async ({ page }) => {
    await page.goto('/(tabs)/index');
    
    // Check for hero section
    await expect(page.locator('[class*="hero"], [class*="banner"]').first()).toBeVisible({ timeout: 10000 });
  });

  test('should display categories', async ({ page }) => {
    await page.goto('/(tabs)/index');
    
    // Check for categories
    await expect(page.locator('text=/categories|الأقسام/i')).toBeVisible({ timeout: 10000 });
  });

  test('should navigate to series details', async ({ page }) => {
    await page.goto('/(tabs)/index');
    
    // Wait for content to load
    await page.waitForSelector('[class*="card"], [class*="series"]', { timeout: 10000 });
    
    // Click on first series
    await page.locator('[class*="card"], [class*="series"]').first().click();
    
    // Should navigate to series details
    await expect(page).toHaveURL(/\/series\//);
  });
});

test.describe('Series Details', () => {
  test('should display series information', async ({ page }) => {
    // Navigate directly to a series
    await page.goto('/series/test-series-id');
    
    // Check for title
    await expect(page.locator('[class*="title"], [class*="series"]').first()).toBeVisible({ timeout: 10000 });
  });

  test('should display episodes list', async ({ page }) => {
    await page.goto('/series/test-series-id');
    
    // Check for episodes
    await expect(page.locator('text=/episodes|الحلقات/i')).toBeVisible({ timeout: 10000 });
  });

  test('should play free episode', async ({ page }) => {
    await page.goto('/series/test-series-id');
    
    // Wait for episodes to load
    await page.waitForSelector('[class*="episode"]', { timeout: 10000 });
    
    // Click on first free episode
    await page.locator('[class*="episode"]').first().click();
    
    // Should navigate to video player
    await expect(page).toHaveURL(/\/video-player/);
  });
});

test.describe('Coins & Shop', () => {
  test('should display coin balance', async ({ page }) => {
    // Assuming user is logged in
    await page.goto('/(tabs)/profile');
    
    // Check for coin balance
    await expect(page.locator('text=/coins|عملات/i')).toBeVisible({ timeout: 10000 });
  });

  test('should display shop packages', async ({ page }) => {
    await page.goto('/shop');
    
    // Check for packages
    await expect(page.locator('text=/package|باقة/i')).toBeVisible({ timeout: 10000 });
  });

  test('should show daily bonus', async ({ page }) => {
    await page.goto('/coins');
    
    // Check for daily bonus button
    await expect(page.locator('text=/daily|يومي/i')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Settings', () => {
  test('should display settings options', async ({ page }) => {
    await page.goto('/settings');
    
    // Check for settings
    await expect(page.locator('text=/settings|إعدادات/i')).toBeVisible({ timeout: 10000 });
  });

  test('should change language', async ({ page }) => {
    await page.goto('/settings');
    
    // Click language option
    await page.click('text=/language|اللغة/i');
    
    // Select Arabic or English
    await page.click('text=/العربية|Arabic/');
    
    // UI should update
    await expect(page.locator('text=/الرئيسية|home/i')).toBeVisible({ timeout: 5000 });
  });

  test('should sign out', async ({ page }) => {
    await page.goto('/settings');
    
    // Click sign out
    await page.click('text=/sign out|تسجيل الخروج/i');
    
    // Should navigate to sign in
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
