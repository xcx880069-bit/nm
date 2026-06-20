import Foundation
import LocalAuthentication

/// Biometric authentication service for iOS
final class BiometricAuthService {
    
    static let shared = BiometricAuthService()
    
    private let context = LAContext()
    
    private init() {}
    
    // MARK: - Biometric Type
    
    enum BiometricType {
        case none
        case touchID
        case faceID
        
        var displayName: String {
            switch self {
            case .none: return "None"
            case .touchID: return "Touch ID"
            case .faceID: return "Face ID"
            }
        }
    }
    
    // MARK: - Check Availability
    
    /// Check if biometric authentication is available
    var biometricType: BiometricType {
        var error: NSError?
        
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) else {
            return .none
        }
        
        switch context.biometryType {
        case .touchID:
            return .touchID
        case .faceID:
            return .faceID
        case .opticID:
            return .none
        case .none:
            return .none
        @unknown default:
            return .none
        }
    }
    
    /// Check if biometrics are available
    var isBiometricAvailable: Bool {
        var error: NSError?
        return context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
    }
    
    /// Check if device passcode is set
    var isPasscodeSet: Bool {
        var error: NSError?
        return context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error)
    }
    
    // MARK: - Authentication
    
    /// Authenticate using biometrics
    func authenticate(reason: String, completion: @escaping (Result<Bool, Error>) -> Void) {
        let localContext = LAContext()
        localContext.localizedFallbackTitle = "Use Passcode"
        localContext.localizedCancelTitle = "Cancel"
        
        var error: NSError?
        
        guard localContext.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) else {
            completion(.failure(error ?? BiometricError.notAvailable))
            return
        }
        
        localContext.evaluatePolicy(
            .deviceOwnerAuthenticationWithBiometrics,
            localizedReason: reason
        ) { success, authError in
            DispatchQueue.main.async {
                if success {
                    completion(.success(true))
                } else {
                    completion(.failure(authError ?? BiometricError.failed))
                }
            }
        }
    }
    
    /// Authenticate with fallback to passcode
    func authenticateWithFallback(reason: String, completion: @escaping (Result<Bool, Error>) -> Void) {
        let localContext = LAContext()
        
        var error: NSError?
        
        guard localContext.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) else {
            completion(.failure(error ?? BiometricError.notAvailable))
            return
        }
        
        localContext.evaluatePolicy(
            .deviceOwnerAuthentication,
            localizedReason: reason
        ) { success, authError in
            DispatchQueue.main.async {
                if success {
                    completion(.success(true))
                } else {
                    completion(.failure(authError ?? BiometricError.failed))
                }
            }
        }
    }
    
    // MARK: - Async/Await Support
    
    /// Authenticate using biometrics (async)
    @available(iOS 13.0, *)
    func authenticate(reason: String) async throws -> Bool {
        return try await withCheckedThrowingContinuation { continuation in
            authenticate(reason: reason) { result in
                switch result {
                case .success(let success):
                    continuation.resume(returning: success)
                case .failure(let error):
                    continuation.resume(throwing: error)
                }
            }
        }
    }
    
    // MARK: - Store Credential
    
    /// Store biometric credential in Keychain
    func storeCredential(_ credential: Data, forKey key: String) -> Bool {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecValueData as String: credential,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly
        ]
        
        SecItemDelete(query as CFDictionary)
        let status = SecItemAdd(query as CFDictionary, nil)
        return status == errSecSuccess
    }
    
    /// Retrieve biometric credential from Keychain
    func retrieveCredential(forKey key: String) -> Data? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        
        guard status == errSecSuccess else { return nil }
        return result as? Data
    }
    
    /// Delete biometric credential from Keychain
    func deleteCredential(forKey key: String) -> Bool {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key
        ]
        
        let status = SecItemDelete(query as CFDictionary)
        return status == errSecSuccess || status == errSecItemNotFound
    }
}

// MARK: - Errors

enum BiometricError: Error {
    case notAvailable
    case notEnrolled
    case lockout
    case failed
    case cancelled
    case passcodeNotSet
    
    var localizedDescription: String {
        switch self {
        case .notAvailable:
            return "Biometric authentication is not available"
        case .notEnrolled:
            return "No biometric data is enrolled"
        case .lockout:
            return "Biometric authentication is locked out"
        case .failed:
            return "Authentication failed"
        case .cancelled:
            return "Authentication was cancelled"
        case .passcodeNotSet:
            return "Device passcode is not set"
        }
    }
}
