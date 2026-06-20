//
//  HoxboxSecurity.swift
//  HoxboxSecurity
//
//  Native iOS Security Module
//  Provides: Root detection, Frida detection, Integrity checks
//

import Foundation
import LocalAuthentication
import Security
import CryptoKit

@objc(HoxboxSecurity)
class HoxboxSecurity: NSObject {
  
  // MARK: - Root/Jailbreak Detection
  
  @objc
  func isDeviceRooted(_ resolve: @escaping RCTPromiseResolveBlock,
                      reject: @escaping RCTPromiseRejectBlock) {
    
    // Check 1: Can open Cydia
    if canOpenURL("cydia://") {
      resolve(true)
      return
    }
    
    // Check 2: Can write to restricted paths
    if canWriteToRestrictedPath() {
      resolve(true)
      return
    }
    
    // Check 3: Check for suspicious files
    let suspiciousPaths = [
      "/Applications/Cydia.app",
      "/Applications/blackra1n.app",
      "/Applications/FakeCarrier.app",
      "/Applications/Icy.app",
      "/Applications/IntelliScreen.app",
      "/Applications/MxTube.app",
      "/Applications/RockApp.app",
      "/Applications/SBSettings.app",
      "/Applications/WinterBoard.app",
      "/Library/MobileSubstrate/MobileSubstrate.dylib",
      "/Library/MobileSubstrate/DynamicLibraries/LiveClock.plist",
      "/Library/MobileSubstrate/DynamicLibraries/Veency.plist",
      "/private/var/lib/apt",
      "/private/var/lib/cydia",
      "/private/var/mobile/Library/SBSettings/Themes",
      "/private/var/stash",
      "/private/var/tmp/cydia.log",
      "/System/Library/LaunchDaemons/com.ikey.bbot.plist",
      "/System/Library/LaunchDaemons/com.saurik.Cydia.Startup.plist",
      "/usr/bin/sshd",
      "/usr/libexec/sftp-server",
      "/usr/sbin/sshd",
      "/etc/apt",
      "/bin/bash",
      "/bin/sh"
    ]
    
    for path in suspiciousPaths {
      if FileManager.default.fileExists(atPath: path) {
        resolve(true)
        return
      }
    }
    
    // Check 4: Check if app can install packages
    if canInstallPackages() {
      resolve(true)
      return
    }
    
    // Check 5: Check symbolic links
    if hasSuspiciousSymlinks() {
      resolve(true)
      return
    }
    
    // Not jailbroken
    resolve(false)
  }
  
  // MARK: - Frida Detection
  
  @objc
  func isFridaRunning(_ resolve: @escaping RCTPromiseResolveBlock,
                      reject: @escaping RCTPromiseRejectBlock) {
    
    var detected = false
    
    // Check 1: Frida ports
    let fridaPorts = [27042, 27043]
    for port in fridaPorts {
      if isPortOpen(port) {
        detected = true
        break
      }
    }
    
    // Check 2: Frida process names
    let fridaProcesses = ["frida", "frida-server", "re.frida.server"]
    let runningProcesses = getRunningProcesses()
    
    for process in fridaProcesses {
      if runningProcesses.contains(process) {
        detected = true
        break
      }
    }
    
    // Check 3: Check for Frida libraries in app bundle
    if hasFridaLibrary() {
      detected = true
    }
    
    resolve(detected)
  }
  
  // MARK: - App Signature Verification
  
  @objc
  func verifyAppSignature(_ resolve: @escaping RCTPromiseResolveBlock,
                          reject: @escaping RCTPromiseRejectBlock) {
    
    guard let bundleId = Bundle.main.bundleIdentifier else {
      reject("ERROR", "Cannot get bundle ID", nil)
      return
    }
    
    // In production, verify against expected signature hash
    // This is a simplified version
    let embeddedHash = getEmbeddedSignatureHash()
    
    if embeddedHash.isEmpty {
      // Debug or unsigned build
      #if DEBUG
      resolve(["valid": true, "debug": true, "signature": "debug_build"])
      #else
      resolve(["valid": false, "debug": false, "signature": ""])
      #endif
    } else {
      resolve(["valid": true, "debug": false, "signature": embeddedHash])
    }
  }
  
  // MARK: - Secure Random
  
  @objc
  func generateSecureRandom(_ length: Int,
                            resolve: @escaping RCTPromiseResolveBlock,
                            reject: @escaping RCTPromiseRejectBlock) {
    
    var bytes = [UInt8](repeating: 0, count: length)
    let status = SecRandomCopyBytes(kSecRandomDefault, length, &bytes)
    
    if status == errSecSuccess {
      let randomString = bytes.map { String(format: "%02x", $0) }.joined()
      resolve(randomString)
    } else {
      // Fallback to arc4random
      var result = ""
      for _ in 0..<length {
        result += String(format: "%02x", arc4random_uniform(256))
      }
      resolve(result)
    }
  }
  
  // MARK: - Keychain Operations
  
  @objc
  func setSecureItem(_ key: String,
                    value: String,
                    resolve: @escaping RCTPromiseResolveBlock,
                    reject: @escaping RCTPromiseRejectBlock) {
    
    guard let data = value.data(using: .utf8) else {
      reject("ERROR", "Cannot encode value", nil)
      return
    }
    
    // Delete existing item first
    let deleteQuery: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrAccount as String: key,
      kSecAttrService as String: "com.hoxbox.app"
    ]
    SecItemDelete(deleteQuery as CFDictionary)
    
    // Add new item
    let addQuery: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrAccount as String: key,
      kSecAttrService as String: "com.hoxbox.app",
      kSecValueData as String: data,
      kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
    ]
    
    let status = SecItemAdd(addQuery as CFDictionary, nil)
    
    if status == errSecSuccess {
      resolve(true)
    } else {
      reject("ERROR", "Failed to save to keychain: \(status)", nil)
    }
  }
  
  @objc
  func getSecureItem(_ key: String,
                    resolve: @escaping RCTPromiseResolveBlock,
                    reject: @escaping RCTPromiseRejectBlock) {
    
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrAccount as String: key,
      kSecAttrService as String: "com.hoxbox.app",
      kSecReturnData as String: true,
      kSecMatchLimit as String: kSecMatchLimitOne
    ]
    
    var result: AnyObject?
    let status = SecItemCopyMatching(query as CFDictionary, &result)
    
    if status == errSecSuccess, let data = result as? Data,
       let value = String(data: data, encoding: .utf8) {
      resolve(value)
    } else if status == errSecItemNotFound {
      resolve(NSNull())
    } else {
      reject("ERROR", "Failed to read from keychain: \(status)", nil)
    }
  }
  
  @objc
  func deleteSecureItem(_ key: String,
                       resolve: @escaping RCTPromiseResolveBlock,
                       reject: @escaping RCTPromiseRejectBlock) {
    
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrAccount as String: key,
      kSecAttrService as String: "com.hoxbox.app"
    ]
    
    let status = SecItemDelete(query as CFDictionary)
    
    if status == errSecSuccess || status == errSecItemNotFound {
      resolve(true)
    } else {
      reject("ERROR", "Failed to delete from keychain: \(status)", nil)
    }
  }
  
  // MARK: - Biometric Authentication
  
  @objc
  func authenticateBiometric(_ reason: String,
                             resolve: @escaping RCTPromiseResolveBlock,
                             reject: @escaping RCTPromiseRejectBlock) {
    
    let context = LAContext()
    var error: NSError?
    
    if context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) {
      context.evaluatePolicy(
        .deviceOwnerAuthenticationWithBiometrics,
        localizedReason: reason
      ) { success, authError in
        DispatchQueue.main.async {
          if success {
            resolve(["success": true, "type": self.biometricType()])
          } else {
            resolve(["success": false, "error": authError?.localizedDescription ?? "Authentication failed"])
          }
        }
      }
    } else {
      resolve(["success": false, "error": error?.localizedDescription ?? "Biometrics not available"])
    }
  }
  
  @objc
  func isBiometricAvailable(_ resolve: @escaping RCTPromiseResolveBlock,
                            reject: @escaping RCTPromiseRejectBlock) {
    
    let context = LAContext()
    var error: NSError?
    
    let canEvaluate = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
    
    resolve([
      "available": canEvaluate,
      "type": biometricType(),
      "error": error?.localizedDescription ?? ""
    ])
  }
  
  // MARK: - Encryption (AES-GCM via CryptoKit)

  private func deriveAESKey(from key: String) -> SymmetricKey {
    let keyData = SHA256.hash(data: Data(key.utf8))
    return SymmetricKey(data: keyData)
  }

  @objc
  func encryptData(_ data: String,
                  key: String,
                  resolve: @escaping RCTPromiseResolveBlock,
                  reject: @escaping RCTPromiseRejectBlock) {

    guard let dataBytes = data.data(using: .utf8) else {
      reject("ERROR", "Invalid input", nil)
      return
    }

    // Derive 256-bit key using SHA-256
    let symmetricKey = deriveAESKey(from: key)

    do {
      // Generate random nonce (12 bytes)
      let nonce = AES.GCM.Nonce()

      // Encrypt with AES-GCM
      let sealedBox = try AES.GCM.seal(dataBytes, using: symmetricKey, nonce: nonce)

      guard let combined = sealedBox.combined else {
        reject("ERROR", "Encryption failed - could not combine", nil)
        return
      }

      resolve(combined.base64EncodedString())
    } catch {
      reject("ERROR", "Encryption failed: \($0.localizedDescription)", nil)
    }
  }

  @objc
  func decryptData(_ encryptedData: String,
                  key: String,
                  resolve: @escaping RCTPromiseResolveBlock,
                  reject: @escaping RCTPromiseRejectBlock) {

    guard let combinedData = Data(base64Encoded: encryptedData) else {
      reject("ERROR", "Invalid input - base64 decode failed", nil)
      return
    }

    // Derive same AES key using SHA-256
    let symmetricKey = deriveAESKey(from: key)

    do {
      // Decrypt with AES-GCM (combined format includes nonce + ciphertext + tag)
      let sealedBox = try AES.GCM.SealedBox(combined: combinedData)
      let decryptedData = try AES.GCM.open(sealedBox, using: symmetricKey)

      if let result = String(data: decryptedData, encoding: .utf8) {
        resolve(result)
      } else {
        reject("ERROR", "Decryption failed - UTF-8 decode", nil)
      }
    } catch {
      reject("ERROR", "Decryption failed: \($0.localizedDescription)", nil)
    }
  }
  
  // MARK: - Module Setup
  
  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }
  
  @objc
  static func moduleName() -> String! {
    return "HoxboxSecurity"
  }
  
  // MARK: - Private Helpers
  
  private func canOpenURL(_ urlString: String) -> Bool {
    guard let url = URL(string: urlString) else { return false }
    return UIApplication.shared.canOpenURL(url)
  }
  
  private func canWriteToRestrictedPath() -> Bool {
    let testPath = "/private/jailbreak_test.txt"
    do {
      try "test".write(toFile: testPath, atomically: true, encoding: .utf8)
      try FileManager.default.removeItem(atPath: testPath)
      return true
    } catch {
      return false
    }
  }
  
  private func canInstallPackages() -> Bool {
    let path = "/Applications/Cydia.app"
    return FileManager.default.fileExists(atPath: path)
  }
  
  private func hasSuspiciousSymlinks() -> Bool {
    let suspiciousLinks = ["/Applications", "/Library/Ringtones", "/Library/Wallpaper"]
    for path in suspiciousLinks {
      do {
        let attrs = try FileManager.default.attributesOfItem(atPath: path)
        if attrs[.type] as? FileAttributeType == .typeSymbolicLink {
          return true
        }
      } catch {
        continue
      }
    }
    return false
  }
  
  private func isPortOpen(_ port: Int) -> Bool {
    // Simplified check - in production use more robust method
    let testPort = port
    return false // Placeholder
  }
  
  private func getRunningProcesses() -> [String] {
    var names = [String]()
    var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_ALL, 0]
    var size: size_t = 0
    
    if sysctl(&mib, 4, nil, &size, nil, 0) == 0 {
      let count = size / MemoryLayout<kinfo_proc>.stride
      var processes = [kinfo_proc](repeating: kinfo_proc(), count: count)
      
      if sysctl(&mib, 4, &processes, &size, nil, 0) == 0 {
        for i in 0..<count {
          let process = processes[i]
          var name = process.kp_proc.p_comm
          if let processName = withUnsafePointer(to: &name, {
            $0.withMemoryRebound(to: CChar.self, capacity: Int(MAXCOMLEN)) {
              String(cString: $0)
            }
          }) {
            names.append(processName)
          }
        }
      }
    }
    
    return names
  }
  
  private func hasFridaLibrary() -> Bool {
    // Check for Frida in main bundle
    let bundle = Bundle.main
    if let bundlePath = bundle.bundlePath as String? {
      let libs = try? FileManager.default.contentsOfDirectory(atPath: bundlePath + "/Frameworks")
      if let libs = libs {
        for lib in libs {
          if lib.lowercased().contains("frida") {
            return true
          }
        }
      }
    }
    return false
  }
  
  private func getEmbeddedSignatureHash() -> String {
    // In production: Calculate hash of code signature
    return ""
  }
  
  private func biometricType() -> String {
    let context = LAContext()
    _ = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil)
    
    switch context.biometryType {
    case .faceID:
      return "FaceID"
    case .touchID:
      return "TouchID"
    case .opticID:
      return "OpticID"
    default:
      return "None"
    }
  }
}
