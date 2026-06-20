import Foundation
import Security

/// Network service with certificate pinning for iOS
final class NetworkService: NSObject {
    
    static let shared = NetworkService()
    
    private let session: URLSession
    private let pinnedCertificates: [SecCertificate]
    private let pinnedHosts: [String]
    
    private override init() {
        // Load pinned certificates
        self.pinnedCertificates = SecurityService.shared.loadPinnedCertificates(filenames: [
            "api_hoxbox_app",
            "auth_hoxbox_app"
        ])
        
        self.pinnedHosts = [
            "api.hoxbox.app",
            "auth.hoxbox.app"
        ]
        
        // Configure session
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 30
        config.timeoutIntervalForResource = 60
        config.waitsForConnectivity = true
        
        self.session = URLSession(configuration: config)
        
        super.init()
    }
    
    // MARK: - Request Methods
    
    /// Perform GET request
    func get(url: URL, headers: [String: String]? = nil) async throws -> Data {
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        
        headers?.forEach { request.setValue($1, forHTTPHeaderField: $0) }
        
        return try await performRequest(request)
    }
    
    /// Perform POST request
    func post(url: URL, body: Data?, headers: [String: String]? = nil) async throws -> Data {
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.httpBody = body
        
        headers?.forEach { request.setValue($1, forHTTPHeaderField: $0) }
        
        return try await performRequest(request)
    }
    
    /// Perform PUT request
    func put(url: URL, body: Data?, headers: [String: String]? = nil) async throws -> Data {
        var request = URLRequest(url: url)
        request.httpMethod = "PUT"
        request.httpBody = body
        
        headers?.forEach { request.setValue($1, forHTTPHeaderField: $0) }
        
        return try await performRequest(request)
    }
    
    /// Perform DELETE request
    func delete(url: URL, headers: [String: String]? = nil) async throws -> Data {
        var request = URLRequest(url: url)
        request.httpMethod = "DELETE"
        
        headers?.forEach { request.setValue($1, forHTTPHeaderField: $0) }
        
        return try await performRequest(request)
    }
    
    // MARK: - Request Execution
    
    private func performRequest(_ request: URLRequest) async throws -> Data {
        // Check if certificate pinning is needed
        if shouldPin(host: request.url?.host ?? "") {
            return try await performPinnedRequest(request)
        } else {
            return try await performRegularRequest(request)
        }
    }
    
    private func performPinnedRequest(_ request: URLRequest) async throws -> Data {
        return try await withCheckedThrowingContinuation { continuation in
            let task = session.dataTask(with: request) { data, response, error in
                if let error = error {
                    continuation.resume(throwing: error)
                    return
                }
                
                guard let httpResponse = response as? HTTPURLResponse else {
                    continuation.resume(throwing: NetworkError.invalidResponse)
                    return
                }
                
                guard (200...299).contains(httpResponse.statusCode) else {
                    continuation.resume(throwing: NetworkError.httpError(statusCode: httpResponse.statusCode))
                    return
                }
                
                guard let data = data else {
                    continuation.resume(throwing: NetworkError.noData)
                    return
                }
                
                continuation.resume(returning: data)
            }
            
            task.resume()
        }
    }
    
    private func performRegularRequest(_ request: URLRequest) async throws -> Data {
        let (data, response) = try await session.data(for: request)
        
        guard let httpResponse = response as? HTTPURLResponse else {
            throw NetworkError.invalidResponse
        }
        
        guard (200...299).contains(httpResponse.statusCode) else {
            throw NetworkError.httpError(statusCode: httpResponse.statusCode)
        }
        
        return data
    }
    
    // MARK: - Certificate Pinning
    
    private func shouldPin(host: String) -> Bool {
        return pinnedHosts.contains { host.hasSuffix($0) }
    }
    
    // MARK: - Upload
    
    /// Upload file with progress
    func uploadFile(url: URL, fileURL: URL, headers: [String: String]? = nil, progress: ((Double) -> Void)? = nil) async throws -> Data {
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        
        headers?.forEach { request.setValue($1, forHTTPHeaderField: $0) }
        
        // Create multipart form data
        let boundary = UUID().uuidString
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        
        let fileData = try Data(contentsOf: fileURL)
        let body = createMultipartBody(boundary: boundary, fileData: fileData, fileName: fileURL.lastPathComponent)
        
        return try await uploadData(url: url, data: body, headers: ["Content-Type": "multipart/form-data; boundary=\(boundary)"], progress: progress)
    }
    
    private func uploadData(url: URL, data: Data, headers: [String: String]?, progress: ((Double) -> Void)?) async throws -> Data {
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.httpBody = data
        
        headers?.forEach { request.setValue($1, forHTTPHeaderField: $0) }
        
        let (responseData, response) = try await session.data(for: request)
        
        guard let httpResponse = response as? HTTPURLResponse else {
            throw NetworkError.invalidResponse
        }
        
        guard (200...299).contains(httpResponse.statusCode) else {
            throw NetworkError.httpError(statusCode: httpResponse.statusCode)
        }
        
        return responseData
    }
    
    private func createMultipartBody(boundary: String, fileData: Data, fileName: String) -> Data {
        var body = Data()
        
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"file\"; filename=\"\(fileName)\"\r\n".data(using: .utf8)!)
        body.append("Content-Type: application/octet-stream\r\n\r\n".data(using: .utf8)!)
        body.append(fileData)
        body.append("\r\n--\(boundary)--\r\n".data(using: .utf8)!)
        
        return body
    }
}

// MARK: - URLSessionDelegate

extension NetworkService: URLSessionDelegate {
    func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge, completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        
        guard challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust,
              let serverTrust = challenge.protectionSpace.serverTrust,
              shouldPin(host: challenge.protectionSpace.host) else {
            completionHandler(.performDefaultHandling, nil)
            return
        }
        
        // Validate certificate
        if SecurityService.shared.validateCertificate(serverTrust: serverTrust, pinnedCertificates: pinnedCertificates) {
            let credential = URLCredential(trust: serverTrust)
            completionHandler(.useCredential, credential)
        } else {
            // Certificate validation failed - possible MITM attack
            completionHandler(.cancelAuthenticationChallenge, nil)
            NotificationCenter.default.post(name: .certificatePinningFailed, object: nil)
        }
    }
}

// MARK: - Notification Names

extension Notification.Name {
    static let certificatePinningFailed = Notification.Name("certificatePinningFailed")
}

// MARK: - Errors

enum NetworkError: Error {
    case invalidResponse
    case noData
    case httpError(statusCode: Int)
    case certificatePinningFailed
    case timeout
    case noConnection
    
    var localizedDescription: String {
        switch self {
        case .invalidResponse:
            return "Invalid server response"
        case .noData:
            return "No data received"
        case .httpError(let statusCode):
            return "HTTP error: \(statusCode)"
        case .certificatePinningFailed:
            return "Certificate validation failed"
        case .timeout:
            return "Request timed out"
        case .noConnection:
            return "No internet connection"
        }
    }
}
