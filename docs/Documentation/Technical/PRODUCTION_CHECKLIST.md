# HOXBOX Production Checklist

## Android Build
- [ ] Update keystore (Android-App/Release/debug.keystore)
- [ ] Set EXPO_PUBLIC_API_URL in .env.production
- [ ] Run: `eas build --platform android --profile production`
- [ ] Download APK/AAB from EAS dashboard

## iOS Build  
- [ ] Set Apple Developer credentials in eas.json
- [ ] Run: `eas build --platform ios --profile production`
- [ ] Download IPA from EAS dashboard

## Backend Deployment
- [ ] Set DATABASE_URL in Backend/.env.production
- [ ] Run: `npm run build && npm run start:prod`
- [ ] Configure Redis for production

## Dashboard Deployment
- [ ] Set NEXT_PUBLIC_SUPABASE_URL
- [ ] Run: `npm run build && npm start`
