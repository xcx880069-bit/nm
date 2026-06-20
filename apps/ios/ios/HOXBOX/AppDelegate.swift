import UIKit
import UserNotifications
import React

@main
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        
        // Configure notifications
        self.configureNotifications()
        
        // Configure appearance
        self.configureAppearance()
        
        // Configure deep linking
        self.configureDeepLinking()
        
        return true
    }

    // MARK: - UISceneSession Lifecycle

    func application(_ application: UIApplication, configurationForConnecting connectingSceneSession: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        return UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
    }

    func application(_ application: UIApplication, didDiscardSceneSessions sceneSessions: Set<UISceneSession>) {
    }

    // MARK: - Push Notifications

    private func configureNotifications() {
        UNUserNotificationCenter.current().delegate = self
        
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, error in
            if granted {
                DispatchQueue.main.async {
                    UIApplication.shared.registerForRemoteNotifications()
                }
            }
        }
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        let tokenParts = deviceToken.map { data in String(format: "%02.2hhx", data) }
        let token = tokenParts.joined()
        print("Device Token: \(token)")
        
        // Store token securely in Keychain
        SecurityService.shared.saveToKeychain(key: "deviceToken", value: token)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        print("Failed to register for remote notifications: \(error.localizedDescription)")
    }

    // MARK: - Appearance Configuration

    private func configureAppearance() {
        // Navigation bar appearance
        let navBarAppearance = UINavigationBarAppearance()
        navBarAppearance.configureWithOpaqueBackground()
        navBarAppearance.backgroundColor = UIColor.systemBackground
        navBarAppearance.titleTextAttributes = [.foregroundColor: UIColor.label]
        navBarAppearance.largeTitleTextAttributes = [.foregroundColor: UIColor.label]

        UINavigationBar.appearance().standardAppearance = navBarAppearance
        UINavigationBar.appearance().scrollEdgeAppearance = navBarAppearance
        UINavigationBar.appearance().compactAppearance = navBarAppearance
        UINavigationBar.appearance().tintColor = .systemBlue

        // Tab bar appearance
        let tabBarAppearance = UITabBarAppearance()
        tabBarAppearance.configureWithOpaqueBackground()
        tabBarAppearance.backgroundColor = UIColor.systemBackground

        UITabBar.appearance().standardAppearance = tabBarAppearance
        UITabBar.appearance().scrollEdgeAppearance = tabBarAppearance
        UITabBar.appearance().tintColor = .systemBlue
    }

    // MARK: - Deep Linking

    private func configureDeepLinking() {
        // Configure URL schemes
        if let urlTypes = Bundle.main.infoDictionary?["CFBundleURLTypes"] as? [[String: Any]] {
            for urlType in urlTypes {
                if let schemes = urlType["CFBundleURLSchemes"] as? [String] {
                    print("Registered URL schemes: \(schemes)")
                }
            }
        }
    }

    // MARK: - Security

    func application(_ application: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey : Any] = [:]) -> Bool {
        return self.handleDeepLink(url: url)
    }

    private func handleDeepLink(url: URL) -> Bool {
        guard let components = URLComponents(url: url, resolvingAgainstBaseURL: true) else {
            return false
        }

        if url.scheme == "hoxbox" {
            return handleHOXBOXScheme(components: components)
        } else if url.scheme == "https" {
            return handleUniversalLink(components: components)
        }

        return false
    }

    private func handleHOXBOXScheme(components: URLComponents) -> Bool {
        guard let host = components.host else { return false }

        switch host {
        case "series":
            if let seriesId = components.queryItems?.first(where: { $0.name == "id" })?.value {
                NotificationCenter.default.post(name: .openSeries, object: nil, userInfo: ["seriesId": seriesId])
                return true
            }
        case "episode":
            if let episodeId = components.queryItems?.first(where: { $0.name == "id" })?.value {
                NotificationCenter.default.post(name: .openEpisode, object: nil, userInfo: ["episodeId": episodeId])
                return true
            }
        case "auth":
            if let token = components.queryItems?.first(where: { $0.name == "token" })?.value {
                NotificationCenter.default.post(name: .authToken, object: nil, userInfo: ["token": token])
                return true
            }
        default:
            break
        }

        return false
    }

    private func handleUniversalLink(components: URLComponents) -> Bool {
        let pathComponents = components.path.split(separator: "/")
        
        if pathComponents.first == "series", pathComponents.count > 1 {
            let seriesId = String(pathComponents[1])
            NotificationCenter.default.post(name: .openSeries, object: nil, userInfo: ["seriesId": seriesId])
            return true
        }
        
        return false
    }
}

// MARK: - UNUserNotificationCenterDelegate

extension AppDelegate: UNUserNotificationCenterDelegate {
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .badge, .sound])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        let userInfo = response.notification.request.content.userInfo
        
        if let type = userInfo["type"] as? String {
            switch type {
            case "series":
                if let seriesId = userInfo["seriesId"] as? String {
                    NotificationCenter.default.post(name: .openSeries, object: nil, userInfo: ["seriesId": seriesId])
                }
            case "episode":
                if let episodeId = userInfo["episodeId"] as? String {
                    NotificationCenter.default.post(name: .openEpisode, object: nil, userInfo: ["episodeId": episodeId])
                }
            case "coins":
                NotificationCenter.default.post(name: .openCoins, object: nil)
            default:
                break
            }
        }
        
        completionHandler()
    }
}

// MARK: - Notification Names

extension Notification.Name {
    static let openSeries = Notification.Name("openSeries")
    static let openEpisode = Notification.Name("openEpisode")
    static let openCoins = Notification.Name("openCoins")
    static let authToken = Notification.Name("authToken")
}
