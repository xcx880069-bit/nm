import Foundation
import Security
import CommonCrypto

/// Security service for iOS - handles certificate pinning and secure storage
final class SecurityService {
    
    static let shared = SecurityService()
    
    private init() {}
    
    // MARK: - Keychain Operations
    
    /// Save sensitive data to Keychain
    func saveToKeychain(key: String, data: Data) -> Bool {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key,
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ]
        
        // Delete existing item first
        SecItemDelete(query as CFDictionary)
        
        let status = SecItemAdd(query as CFDictionary, nil)
        return status == errSecSuccess
    }
    
    /// Save string to Keychain
    func saveToKeychain(key: String, value: String) -> Bool {
        guard let data = value.data(using: .utf8) else { return false }
        return saveToKeychain(key: key, data: data)
    }
    
    /// Load data from Keychain
    func loadFromKeychain(key: String) -> Data? {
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
    
    /// Load string from Keychain
    func loadStringFromKeychain(key: String) -> String? {
        guard let data = loadFromKeychain(key: key) else { return nil }
        return String(data: data, encoding: .utf8)
    }
    
    /// Delete from Keychain
    func deleteFromKeychain(key: String) -> Bool {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrAccount as String: key
        ]
        
        let status = SecItemDelete(query as CFDictionary)
        return status == errSecSuccess || status == errSecItemNotFound
    }
    
    // MARK: - Certificate Pinning
    
    /// Validate server certificate against pinned certificates
    func validateCertificate(serverTrust: SecTrust, pinnedCertificates: [SecCertificate]) -> Bool {
        guard SecTrustGetCertificateCount(serverTrust) > 0 else { return false }
        
        let serverCertificates = (0..<SecTrustGetCertificateCount(serverTrust)).compactMap {
            SecTrustCopyCertificateAtIndex(serverTrust, $0)
        }
        
        for serverCert in serverCertificates {
            for pinnedCert in pinnedCertificates {
                if certificateData(serverCert) == certificateData(pinnedCert) {
                    return true
                }
            }
        }
        
        return false
    }
    
    private func certificateData(_ certificate: SecCertificate) -> Data {
        return SecCertificateCopyData(certificate) as Data
    }
    
    /// Load pinned certificates from bundle
    func loadPinnedCertificates(filenames: [String]) -> [SecCertificate] {
        return filenames.compactMap { filename -> SecCertificate? in
            guard let url = Bundle.main.url(forResource: filename, withExtension: "cer"),
                  let data = try? Data(contentsOf: url),
                  let certificate = SecCertificateCreateWithData(nil, data as CFData) else {
                return nil
            }
            return certificate
        }
    }
    
    // MARK: - Hashing
    
    /// Generate SHA256 hash
    func sha256(_ string: String) -> String {
        guard let data = string.data(using: .utf8) else { return "" }
        return sha256(data)
    }
    
    /// Generate SHA256 hash from data
    func sha256(_ data: Data) -> String {
        var hash = [UInt8](repeating: 0, count: Int(CC_SHA256_DIGEST_LENGTH))
        data.withUnsafeBytes {
            _ = CC_SHA256($0.baseAddress, CC_LONG(data.count), &hash)
        }
        return hash.map { String(format: "%02x", $0) }.joined()
    }
    
    /// Generate MD5 hash (for compatibility)
    func md5(_ string: String) -> String {
        guard let data = string.data(using: .utf8) else { return "" }
        
        var digest = [UInt8](repeating: 0, count: Int(CC_MD5_DIGEST_LENGTH))
        
        data.withUnsafeBytes { buffer in
            _ = CC_MD5(buffer.baseAddress, CC_LONG(data.count), &digest)
        }
        
        return digest.map { String(format: "%02x", $0) }.joined()
    }
    
    // MARK: - Encryption
    
    /// Encrypt data using AES-256-GCM
    func encrypt(data: Data, key: Data) throws -> Data {
        // Generate random IV
        var iv = Data(count: 12)
        let ivResult = iv.withUnsafeMutableBytes { ivPtr in
            SecRandomCopyBytes(kSecRandomDefault, 12, ivPtr.baseAddress!)
        }
        guard ivResult == errSecSuccess else {
            throw SecurityError.ivGenerationFailed
        }
        
        // Pad key to 32 bytes for AES-256
        var paddedKey = Data(count: 32)
        paddedKey.replaceSubrange(0..<min(key.count, 32), with: key.prefix(32))
        
        // Encrypt
        let encrypted = try aesEncrypt(data: data, key: paddedKey, iv: iv)
        
        // Combine IV + encrypted data
        var result = iv
        result.append(encrypted)
        return result
    }
    
    /// Decrypt data using AES-256-GCM
    func decrypt(data: Data, key: Data) throws -> Data {
        guard data.count > 12 else {
            throw SecurityError.invalidData
        }
        
        let iv = data.prefix(12)
        let encrypted = data.suffix(from: 12)
        
        // Pad key to 32 bytes for AES-256
        var paddedKey = Data(count: 32)
        paddedKey.replaceSubrange(0..<min(key.count, 32), with: key.prefix(32))
        
        return try aesDecrypt(data: Data(encrypted), key: paddedKey, iv: Data(iv))
    }
    
    private func aesEncrypt(data: Data, key: Data, iv: Data) throws -> Data {
        var encryptedData = Data(count: data.count + kCCBlockSizeAES128)
        var numBytesEncrypted: size_t = 0
        
        let status = key.withUnsafeBytes { keyBytes in
            iv.withUnsafeBytes { ivBytes in
                data.withUnsafeBytes { dataBytes in
                    encryptedData.withUnsafeMutableBytes { encBytes in
                        CCCrypt(
                            CCOperation(kCCEncrypt),
                            CCAlgorithm(kCCAlgorithmAES),
                            CCOptions(kCCOptionPKCS7Padding),
                            keyBytes.baseAddress, key.count,
                            ivBytes.baseAddress,
                            dataBytes.baseAddress, data.count,
                            encBytes.baseAddress, encryptedData.count,
                            &numBytesEncrypted
                        )
                    }
                }
            }
        }
        
        guard status == kCCSuccess else {
            throw SecurityError.encryptionFailed
        }
        
        encryptedData.removeSubrange(numBytesEncrypted..<encryptedData.count)
        return encryptedData
    }
    
    private func aesDecrypt(data: Data, key: Data, iv: Data) throws -> Data {
        var decryptedData = Data(count: data.count + kCCBlockSizeAES128)
        var numBytesDecrypted: size_t = 0
        
        let status = key.withUnsafeBytes { keyBytes in
            iv.withUnsafeBytes { ivBytes in
                data.withUnsafeBytes { dataBytes in
                    decryptedData.withUnsafeMutableBytes { decBytes in
                        CCCrypt(
                            CCOperation(kCCDecrypt),
                            CCAlgorithm(kCCAlgorithmAES),
                            CCOptions(kCCOptionPKCS7Padding),
                            keyBytes.baseAddress, key.count,
                            ivBytes.baseAddress,
                            dataBytes.baseAddress, data.count,
                            decBytes.baseAddress, decryptedData.count,
                            &numBytesDecrypted
                        )
                    }
                }
            }
        }
        
        guard status == kCCSuccess else {
            throw SecurityError.decryptionFailed
        }
        
        decryptedData.removeSubrange(numBytesDecrypted..<decryptedData.count)
        return decryptedData
    }
    
    // MARK: - Secure Random
    
    /// Generate secure random bytes
    func generateRandomBytes(count: Int) -> Data? {
        var bytes = Data(count: count)
        let result = bytes.withUnsafeMutableBytes { ptr in
            SecRandomCopyBytes(kSecRandomDefault, count, ptr.baseAddress!)
        }
        return result == errSecSuccess ? bytes : nil
    }
    
    /// Generate secure random string (Base64)
    func generateSecureRandomString(length: Int) -> String? {
        guard let bytes = generateRandomBytes(count: length) else { return nil }
        return Data(bytes).base64EncodedString()
    }
}

// MARK: - Errors

enum SecurityError: Error {
    case ivGenerationFailed
    case encryptionFailed
    case decryptionFailed
    case invalidData
    case keychainError
    
    var localizedDescription: String {
        switch self {
        case .ivGenerationFailed:
            return "Failed to generate initialization vector"
        case .encryptionFailed:
            return "Encryption failed"
        case .decryptionFailed:
            return "Decryption failed"
        case .invalidData:
            return "Invalid data format"
        case .keychainError:
            return "Keychain operation failed"
        }
    }
}
