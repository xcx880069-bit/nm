# HOXBOX Deployment Guide

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 20+ | Runtime |
| Expo CLI | latest | Project tooling |
| EAS CLI | latest | Build & submit |
| Xcode | 15+ | iOS builds |
| Android Studio | 2024+ | Android builds |

## Environment Variables

```bash
# Required for EAS builds
EXPO_TOKEN=<your-expo-token>

# iOS
APPLE_TEAM_ID=<your-apple-team-id>
APPLE_APP_IDENTIFIER=com.hoxbox.app

# Android
ANDROID_KEYSTORE_PASSWORD=<keystore-password>
ANDROID_KEY_ALIAS=hoxbox
ANDROID_KEY_PASSWORD=<key-password>

# App Config (set in app.json / EAS)
EXPO_PUBLIC_API_BASE_URL=https://api.hoxbox.app
EXPO_PUBLIC_APP_VERSION=1.0.0
```

## Development Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type check
npm run typecheck

# Lint
npx eslint "src/**/*.{ts,tsx}"

# Run tests
npx jest --forceExit
```

## EAS Build Setup

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Log in to Expo
eas login

# Configure EAS (first time only)
eas build:configure
```

## Building for Production

### Android (APK / AAB)
```bash
# Internal testing APK
eas build --platform android --profile preview

# Production AAB (for Play Store)
eas build --platform android --profile production
```

### iOS (IPA)
```bash
# Simulator build
eas build --platform ios --profile development

# Production IPA (for App Store)
eas build --platform ios --profile production
```

### Both Platforms
```bash
eas build --platform all --profile production
```

## OTA (Over-the-Air) Updates

```bash
# Push update to production channel
eas update --channel production --message "Fix: description"

# Push update to staging channel
eas update --channel staging --message "Feature: description"
```

## Store Submission

### Google Play
```bash
eas submit --platform android --latest
```

### Apple App Store
```bash
eas submit --platform ios --latest
```

## EAS Configuration (`eas.json`)

```json
{
  "cli": { "version": ">= 7.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "autoIncrement": true,
      "android": { "buildType": "app-bundle" },
      "ios": { "image": "latest" }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json",
        "track": "production"
      },
      "ios": {
        "appleId": "developer@hoxbox.app",
        "ascAppId": "<app-store-connect-id>",
        "appleTeamId": "<APPLE_TEAM_ID>"
      }
    }
  }
}
```

## Checklist Before Release

- [ ] All tests passing (`npx jest`)
- [ ] No TypeScript errors (`npm run typecheck`)
- [ ] No ESLint errors (`npx eslint src/`)
- [ ] app.json version bumped
- [ ] CHANGELOG.md updated
- [ ] Screenshots updated in store listings
- [ ] Privacy Policy URL valid
- [ ] Terms of Service URL valid
- [ ] App icon and splash screen verified
- [ ] Deep links tested on real devices
- [ ] Arabic RTL layout verified on both platforms
- [ ] VoiceOver / TalkBack accessibility tested
