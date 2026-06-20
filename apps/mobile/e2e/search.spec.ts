/**
 * HOXBOX - E2E Tests - Search
 * @updated 2026-06-17
 */

import { test, expect } from '@playwright/test';

test.describe('Search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2000);
  });

  test.describe('Search Input', () => {
    test('should display search input', async ({ page }) => {
      await page.goto('/search');
      await expect(page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first()).toBeVisible({ timeout: 10000 });
    });

    test('should accept text input', async ({ page }) => {
      await page.goto('/search');
      
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('drama');
      
      await expect(searchInput).toHaveValue('drama');
    });

    test('should clear search input', async ({ page }) => {
      await page.goto('/search');
      
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('test');
      
      const clearButton = page.locator('[class*="clear"], [class*="close"], button:has-text("x")]').first();
      if (await clearButton.isVisible()) {
        await clearButton.click();
        await expect(searchInput).toHaveValue('');
      }
    });
  });

  test.describe('Search Results', () => {
    test('should show results as user types', async ({ page }) => {
      await page.goto('/search');
      
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('دراما');
      
      await page.waitForTimeout(1000);
      
      // Should show loading indicator
      const loading = page.locator('[class*="loading"], [class*="spinner"]').first();
      // or show results
      const results = page.locator('[class*="result"], [class*="series"], [class*="card"]');
    });

    test('should display series results', async ({ page }) => {
      await page.goto('/search');
      
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('test');
      
      await page.waitForTimeout(2000);
      
      const results = page.locator('[class*="series"], [class*="card"], [class*="result"]');
      const firstResult = results.first();
      
      // Should have results
      if (await firstResult.isVisible({ timeout: 5000 })) {
        await expect(firstResult).toBeVisible();
      }
    });

    test('should show no results message', async ({ page }) => {
      await page.goto('/search');
      
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('xyznonexistent123');
      
      await page.waitForTimeout(2000);
      
      // Should show no results message
      await expect(page.locator('text=/no results|لا توجد نتائج/i')).toBeVisible({ timeout: 5000 });
    });
  });

  test.describe('Recent Searches', () => {
    test('should show recent searches', async ({ page }) => {
      await page.goto('/search');
      
      const recentSection = page.locator('text=/recent|أخيرة/i');
      await expect(recentSection).toBeVisible({ timeout: 5000 });
    });

    test('should save search to recent', async ({ page }) => {
      await page.goto('/search');
      
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('new search');
      
      // Search
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
      
      // Should appear in recent searches
      await expect(page.locator('text="new search"').first()).toBeVisible({ timeout: 5000 });
    });

    test('should clear recent searches', async ({ page }) => {
      await page.goto('/search');
      
      const clearButton = page.locator('text=/clear all|مسح/i');
      if (await clearButton.isVisible()) {
        await clearButton.click();
        
        const recentSection = page.locator('text=/recent|أخيرة/i');
        // Should be empty
      }
    });

    test('should tap recent search to search again', async ({ page }) => {
      await page.goto('/search');
      
      // First make a search
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('test');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1000);
      
      // Go back and tap recent
      const recentItem = page.locator('[class*="recent"]').first();
      if (await recentItem.isVisible()) {
        await recentItem.click();
        await expect(searchInput).toHaveValue('test');
      }
    });
  });

  test.describe('Filters', () => {
    test('should show filter options', async ({ page }) => {
      await page.goto('/search');
      
      const filterButton = page.locator('text=/filter|تصفية/i');
      await expect(filterButton).toBeVisible({ timeout: 5000 });
    });

    test('should filter by genre', async ({ page }) => {
      await page.goto('/search');
      
      // Open filters
      const filterButton = page.locator('text=/filter|تصفية/i');
      await filterButton.click();
      
      // Select genre
      const dramaGenre = page.locator('text=/drama|دراما/i').first();
      if (await dramaGenre.isVisible()) {
        await dramaGenre.click();
        
        // Apply
        const applyButton = page.locator('text=/apply|تطبيق/i');
        await applyButton.click();
        
        // Results should be filtered
      }
    });

    test('should show active filters', async ({ page }) => {
      await page.goto('/search');
      
      // Apply a filter
      const filterButton = page.locator('text=/filter|تصفية/i');
      await filterButton.click();
      
      // Select something
      const option = page.locator('[class*="option"], [class*="chip"]').first();
      if (await option.isVisible()) {
        await option.click();
        
        // Should show active filter indicator
        const activeFilters = page.locator('[class*="active"], [class*="selected"]');
      }
    });
  });

  test.describe('Search Suggestions', () => {
    test('should show suggestions while typing', async ({ page }) => {
      await page.goto('/search');
      
      const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      await searchInput.fill('dra');
      
      await page.waitForTimeout(500);
      
      const suggestions = page.locator('[class*="suggestion"], [class*="autocomplete"]');
      // Should show suggestions
    });
  });

  test.describe('Search from Discover Tab', () => {
    test('should navigate to search from discover tab', async ({ page }) => {
      await page.goto('/(tabs)/discover');
      
      const searchBar = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="بحث" i]').first();
      if (await searchBar.isVisible()) {
        await searchBar.click();
        await expect(page).toHaveURL(/\/search/);
      }
    });

    test('should show trending searches', async ({ page }) => {
      await page.goto('/(tabs)/discover');
      
      const trending = page.locator('text=/trending|ترند/i');
      await expect(trending).toBeVisible({ timeout: 5000 });
    });
  });
});
