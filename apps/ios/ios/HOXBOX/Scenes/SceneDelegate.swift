import UIKit
import React

class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = (scene as? UIWindowScene) else { return }

        window = UIWindow(windowScene: windowScene)
        
        // Initialize React Native
        let rootView = RCTRootView(
            bundleURL: ReactNativeConfig.shared.bundleURL,
            moduleName: "HOXBOX",
            initialProperties: nil,
            launchOptions: connectionOptions.urlContexts.map { $0.url }.compactMap { $0 }
        )
        
        if let rootView = rootView {
            rootView.backgroundColor = UIColor.systemBackground
            
            // Configure appearance for dark/light mode
            rootView.traitCollectionChangeValidationBlock = { (traitCollection) -> Void in
                rootView.setBackgroundColor(UIColor.systemBackground)
            }
        }
        
        let rootViewController = UIViewController()
        rootViewController.view = rootView
        
        window?.rootViewController = rootViewController
        window?.makeKeyAndVisible()
        
        // Handle any URL contexts that were passed on launch
        handleURLContexts(connectionOptions.urlContexts)
    }

    func sceneDidDisconnect(_ scene: UIScene) {
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
    }

    func sceneWillResignActive(_ scene: UIScene) {
    }

    func sceneWillEnterForeground(_ scene: UIScene) {
    }

    func sceneDidEnterBackground(_ scene: UIScene) {
    }

    // MARK: - Deep Linking

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        handleURLContexts(URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        handleUserActivity(userActivity)
    }

    private func handleURLContexts(_ urlContexts: Set<UIOpenURLContext>?) {
        guard let urlContexts = urlContexts else { return }
        
        for context in urlContexts {
            let url = context.url
            NotificationCenter.default.post(
                name: .didReceiveDeepLink,
                object: nil,
                userInfo: ["url": url.absoluteString]
            )
        }
    }

    private func handleUserActivity(_ userActivity: NSUserActivity) {
        if userActivity.activityType == NSUserActivityTypeBrowsingWeb,
           let url = userActivity.webpageURL {
            NotificationCenter.default.post(
                name: .didReceiveDeepLink,
                object: nil,
                userInfo: ["url": url.absoluteString]
            )
        }
    }
}

// MARK: - Deep Link Notification

extension Notification.Name {
    static let didReceiveDeepLink = Notification.Name("didReceiveDeepLink")
}
