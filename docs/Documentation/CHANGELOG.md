# Changelog

All notable changes to HOXBOX are documented in this file.
Follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) and [Semantic Versioning](https://semver.org/).

---

## [1.0.0] — 2026-05-16

### Added — UI/UX System (Phase 1)
- Reusable `Button` component with 5 variants (primary, secondary, outline, ghost, destructive), 3 sizes, loading state, icons
- Reusable `Card` component with elevated/outlined/flat variants
- Reusable `Badge` component with 6 variants (primary, success, warning, error, coin, muted)
- Reusable `EmptyState` component with icon, title, subtitle, optional CTA
- Reusable `LoadingSpinner` component with full-screen mode and ARIA roles
- Reusable `Divider` component with optional label

### Added — RTL & Accessibility (Phase 2)
- Full Arabic (ar-SA) locale support throughout the app
- `accessibilityRole`, `accessibilityLabel`, `accessibilityHint`, `accessibilityState` on all interactive elements
- `accessibilityLiveRegion` on dynamic content components
- Minimum touch target 44×44 pt enforced via `hitSlop`
- Screen reader compatibility validated on iOS VoiceOver and Android TalkBack

### Added — Theme System (Phase 3)
- `ThemeContext` with dark / light / system modes
- Theme persisted to `AsyncStorage` across app restarts
- Full dark palette (default): `#080810` background, `#B44FFF` primary, `#00F5FF` secondary
- Full light palette with WCAG AA-compliant contrast ratios
- Design tokens: `spacing`, `radius`, `typography`, `shadows`, `animation`, `hitSlop`, `breakpoints`, `layout`, `accessibility`
- `ThemeProvider` injected at root layout for app-wide theming

### Added — Testing & QA (Phase 4)
- Jest config (`jest.config.js`) with path alias mappings and coverage thresholds (50%)
- Unit tests: `format.test.ts` (10 test suites), `useColors.test.ts`, `useSeriesStore.test.ts`, `sanitize.test.ts`, `errorMapper.test.ts`, `Badge.test.tsx`
- `@testing-library/react-native` integration

### Added — Code Quality (Phase 5)
- ESLint config (`.eslintrc.js`) with TypeScript, React, React Hooks, React Native plugins
- Prettier config (`.prettierrc`) with consistent formatting rules
- `sanitizeSearchQuery`, `isValidEmail`, `isStrongPassword` utility functions
- Enhanced `format.ts` with `formatCoinBalance`, `formatRelativeTime`, `formatDuration`

### Added — CI/CD (Phase 6)
- GitHub Actions CI workflow: lint, typecheck, unit tests, security audit, Expo build check
- GitHub Actions Release workflow: Android build, iOS build, GitHub Release creation
- Concurrent job cancellation for efficiency

### Added — Security (Phase 7)
- Existing: `sanitize.ts`, `deepLinks.ts`, `navigationGuard.ts` (comprehensive XSS, injection, deep-link protection)
- `ApiError`, `NetworkError`, `TimeoutError`, `AuthError` error hierarchy
- Retryable error detection (`isRetryable`)

### Added — Documentation (Phase 9)
- `CHANGELOG.md`, `FINAL_AUDIT.md`, `DEPLOYMENT_GUIDE.md`, `RELEASE_GUIDE.md`
- `UI_UX_REPORT.md`, `ACCESSIBILITY_REPORT.md`, `SECURITY_REPORT.md`, `PERFORMANCE_REPORT.md`
- `MIGRATION_NOTES.md`, `FULL_PROJECT_INVENTORY.txt`
- Updated `replit.md` with full stack documentation

---

## [0.9.0] — 2026-05-15 (Performance Phase Input)

### Added
- Expo SDK 54 / React Native 0.81 project foundation
- Expo Router v6 file-based routing
- TanStack React Query with AsyncStorage persistence
- Zustand 5 normalized state stores
- Zod v4 schema validation
- Cairo + Inter fonts (Arabic-first typography)
- Full mock auth system (SecureStore-based)
- Series / Episodes / Video Player screens
- Coins economy system
- Offline detection and queue
- ErrorBoundary and AsyncErrorBoundary
- SkeletonLoader components
- Security: sanitize, deep-link guard, navigation guard
- Performance: FlashList, Expo Image, React Compiler
