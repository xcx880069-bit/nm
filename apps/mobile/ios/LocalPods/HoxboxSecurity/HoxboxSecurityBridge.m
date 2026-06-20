//
//  HoxboxSecurityBridge.m
//  HoxboxSecurity
//
//  React Native Bridge
//

#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(HoxboxSecurity, NSObject)

// Root Detection
RCT_EXTERN_METHOD(isDeviceRooted:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Frida Detection
RCT_EXTERN_METHOD(isFridaRunning:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Signature Verification
RCT_EXTERN_METHOD(verifyAppSignature:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Secure Random
RCT_EXTERN_METHOD(generateSecureRandom:(int)length
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Keychain
RCT_EXTERN_METHOD(setSecureItem:(NSString *)key
                  value:(NSString *)value
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(getSecureItem:(NSString *)key
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(deleteSecureItem:(NSString *)key
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Biometric
RCT_EXTERN_METHOD(authenticateBiometric:(NSString *)reason
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(isBiometricAvailable:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Encryption
RCT_EXTERN_METHOD(encryptData:(NSString *)data
                  key:(NSString *)key
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(decryptData:(NSString *)encryptedData
                  key:(NSString *)key
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
