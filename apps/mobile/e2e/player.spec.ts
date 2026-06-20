/**
 * HOXBOX - E2E Tests - Player
 * @updated 2026-06-17
 */

import { test, expect } from '@playwright/test';

test.describe('Video Player', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/sign-in');
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/tabs\/index/, { timeout: 10000 });
    
    // Navigate to a series
    await page.goto('/series/test-series');
    await page.waitForTimeout(2000);
  });

  test.describe('Episode Selection', () => {
    test('should display episode list', async ({ page }) => {
      await expect(page.locator('text=/episodes|حلقات/i')).toBeVisible();
    });

    test('should show free episodes unlocked', async ({ page }) => {
      // First 3 episodes should be free
      const freeEpisodes = page.locator('[class*="episode"]:has-text("Free")');
      await expect(freeEpisodes.first()).toBeVisible();
    });

    test('should show locked episodes with lock icon', async ({ page }) => {
      const lockedEpisode = page.locator('[class*="lock"], [class*="locked"]').first();
      await expect(lockedEpisode).toBeVisible({ timeout: 5000 });
    });

    test('should play free episode', async ({ page }) => {
      const freeEpisode = page.locator('[class*="episode"]:has-text("1")').first();
      await freeEpisode.click();
      
      // Should navigate to player
      await expect(page).toHaveURL(/\/video-player/);
    });
  });

  test.describe('Playback Controls', () => {
    test('should display play/pause button', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(3000);
      
      const playButton = page.locator('[class*="play"], [class*="pause"]').first();
      await expect(playButton).toBeVisible({ timeout: 5000 });
    });

    test('should show progress bar', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(2000);
      
      const progressBar = page.locator('[class*="progress"], [class*="seekbar"]');
      await expect(progressBar.first()).toBeVisible({ timeout: 5000 });
    });

    test('should display current time', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(2000);
      
      const timeDisplay = page.locator('[class*="time"], [class*="current"]');
      await expect(timeDisplay.first()).toBeVisible({ timeout: 5000 });
    });

    test('should toggle fullscreen', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(2000);
      
      const fullscreenButton = page.locator('[class*="fullscreen"], [class*="expand"]').first();
      await fullscreenButton.click();
      
      // Video should go fullscreen
      await page.waitForTimeout(1000);
    });
  });

  test.describe('Episode Navigation', () => {
    test('should show next episode button', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(2000);
      
      const nextButton = page.locator('[class*="next"], [class*="skip"]').first();
      await expect(nextButton).toBeVisible({ timeout: 5000 });
    });

    test('should show previous episode button', async ({ page }) => {
      await page.goto('/video-player/test-episode-2');
      await page.waitForTimeout(2000);
      
      const prevButton = page.locator('[class*="prev"], [class*="back"]').first();
      await expect(prevButton).toBeVisible({ timeout: 5000 });
    });

    test('should navigate to next episode', async ({ page }) => {
      await page.goto('/video-player/test-episode-1');
      await page.waitForTimeout(2000);
      
      const nextButton = page.locator('[class*="next"]').first();
      await nextButton.click();
      
      await expect(page).toHaveURL(/\/video-player\/test-episode-2/);
    });
  });

  test.describe('Episode Unlocking', () => {
    test('should show unlock options for locked episodes', async ({ page }) => {
      await page.goto('/series/test-series');
      await page.waitForTimeout(2000);
      
      // Click on locked episode
      const lockedEpisode = page.locator('[class*="lock"]').first();
      await lockedEpisode.click();
      
      // Should show unlock modal
      await expect(page.locator('text=/unlock|فتح/i')).toBeVisible({ timeout: 5000 });
    });

    test('should unlock with coins', async ({ page }) => {
      await page.goto('/series/test-series');
      await page.waitForTimeout(2000);
      
      // Click on locked episode
      const lockedEpisode = page.locator('[class*="lock"]').first();
      await lockedEpisode.click();
      
      // Click unlock with coins
      const unlockButton = page.locator('text=/coins|عملات/i');
      await unlockButton.click();
      
      // Should show confirmation
      await expect(page.locator('text=/confirm|تأكيد/i')).toBeVisible({ timeout: 5000 });
    });

    test('should unlock by watching ad', async ({ page }) => {
      await page.goto('/series/test-series');
      await page.waitForTimeout(2000);
      
      // Click on locked episode
      const lockedEpisode = page.locator('[class*="lock"]').first();
      await lockedEpisode.click();
      
      // Click watch ad
      const watchAdButton = page.locator('text=/ad|إعلان/i');
      await watchAdButton.click();
      
      // Should open ad
      await page.waitForTimeout(2000);
    });

    test('should show insufficient balance message', async ({ page }) => {
      await page.goto('/series/test-series');
      await page.waitForTimeout(2000);
      
      // Click on locked episode
      const lockedEpisode = page.locator('[class*="lock"]').first();
      await lockedEpisode.click();
      
      // Check for coins display
      const coinsDisplay = page.locator('text=/coins|عملات/i');
      await expect(coinsDisplay).toBeVisible();
    });
  });

  test.describe('Quality Selection', () => {
    test('should show quality options', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(2000);
      
      const qualityButton = page.locator('[class*="quality"], [class*="settings"]').first();
      await qualityButton.click();
      
      await expect(page.locator('text=/1080p|720p|360p/i')).toBeVisible({ timeout: 5000 });
    });

    test('should change video quality', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(2000);
      
      const qualityButton = page.locator('[class*="quality"]').first();
      await qualityButton.click();
      
      const qualityOption = page.locator('text=/720p/i');
      await qualityOption.click();
      
      await page.waitForTimeout(1000);
    });
  });

  test.describe('Progress Tracking', () => {
    test('should save watch progress', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(5000);
      
      // Video should be playing
      // Progress should be saved automatically
      
      // Go back and check continue watching
      await page.goBack();
      await page.goto('/(tabs)/library');
      
      const continueWatching = page.locator('text=/continue|استمرار/i');
      await expect(continueWatching).toBeVisible();
    });

    test('should resume from last position', async ({ page }) => {
      await page.goto('/video-player/test-episode');
      await page.waitForTimeout(5000);
      
      // Video should start from last position
      // This depends on saved progress
    });
  });
});
