import CoreLocation
import UIKit
import WebKit

private let adresse = URL(string: "https://remijacoby66.github.io/ACCA-Mosset-Chasseurs/")!
private let fond = UIColor(red: 19 / 255, green: 37 / 255, blue: 30 / 255, alpha: 1)

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.rootViewController = CarnetController()
        w.makeKeyAndVisible()
        window = w
        return true
    }
}

/// Évite que la page retienne le contrôleur en mémoire.
private final class Relais: NSObject, WKScriptMessageHandler {
    weak var cible: CarnetController?
    init(_ cible: CarnetController) { self.cible = cible }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host == adresse.host,
              let m = message.body as? [String: Any] else { return }
        cible?.recoit(m)
    }
}

final class CarnetController: UIViewController {
    private var web: WKWebView!
    private let gps = CLLocationManager()
    private var suivi = false
    private var unique = false
    private var dernierEnvoi = Date.distantPast
    private var fichiers: [ObjectIdentifier: URL] = [:]

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = fond

        let conf = WKWebViewConfiguration()
        conf.limitsNavigationsToAppBoundDomains = true // nécessaire au mode hors réseau
        conf.allowsInlineMediaPlayback = true
        conf.mediaTypesRequiringUserActionForPlayback = []
        if let u = Bundle.main.url(forResource: "pont", withExtension: "js"), let js = try? String(contentsOf: u, encoding: .utf8) {
            conf.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        conf.userContentController.add(Relais(self), name: "carnet")

        web = WKWebView(frame: view.bounds, configuration: conf)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = fond
        web.scrollView.backgroundColor = fond
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsBackForwardNavigationGestures = false
        web.navigationDelegate = self
        web.uiDelegate = self
        view.addSubview(web)

        gps.delegate = self
        gps.pausesLocationUpdatesAutomatically = false
        gps.activityType = .fitness
        gps.showsBackgroundLocationIndicator = true
        for nom in [UIApplication.didEnterBackgroundNotification, UIApplication.willEnterForegroundNotification] {
            NotificationCenter.default.addObserver(self, selector: #selector(regleGps), name: nom, object: nil)
        }
        web.load(URLRequest(url: adresse))
    }

    // MARK: Messages de la page

    fileprivate func recoit(_ m: [String: Any]) {
        switch m["type"] as? String {
        case "gps":
            suivi = m["actif"] as? Bool ?? false
            unique = m["unique"] as? Bool ?? false
            dernierEnvoi = .distantPast
            regleGps()
        case "imprimer":
            let p = UIPrintInteractionController.shared
            p.printFormatter = web.viewPrintFormatter()
            p.present(animated: true)
        default: break
        }
    }

    // MARK: GPS

    @objc private func regleGps() {
        guard suivi || unique else {
            gps.stopUpdatingLocation()
            gps.allowsBackgroundLocationUpdates = false
            return
        }
        switch gps.authorizationStatus {
        case .notDetermined: gps.requestWhenInUseAuthorization()
        case .denied, .restricted: erreurGps(1, "Localisation refusée. Autorise-la dans Réglages.")
        default:
            // seul un suivi demandé par l'appli continue écran verrouillé
            gps.allowsBackgroundLocationUpdates = suivi
            gps.desiredAccuracy = enFond ? kCLLocationAccuracyNearestTenMeters : kCLLocationAccuracyBest
            gps.startUpdatingLocation()
        }
    }

    private var enFond: Bool { UIApplication.shared.applicationState == .background }

    private func erreurGps(_ code: Int, _ texte: String) {
        web.evaluateJavaScript("window.__carnetGps && window.__carnetGps.erreur(\(code), \(json(texte)))")
    }

    private func json(_ x: Any) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: x, options: [.fragmentsAllowed]) else { return "null" }
        return String(data: d, encoding: .utf8) ?? "null"
    }

    // MARK: Petites fenêtres

    private func affiche(_ c: UIViewController, sinon: () -> Void) {
        var haut: UIViewController = self
        while let p = haut.presentedViewController, !p.isBeingDismissed { haut = p }
        guard haut.viewIfLoaded?.window != nil else { sinon(); return }
        c.popoverPresentationController?.sourceView = view
        haut.present(c, animated: true)
    }
}

extension CarnetController: CLLocationManagerDelegate {
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { if suivi || unique { regleGps() } }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let l = locations.last, l.horizontalAccuracy >= 0, abs(l.timestamp.timeIntervalSinceNow) < 30 else { return }
        // écran verrouillé : une position toutes les 10 secondes suffit et ménage la batterie
        guard unique || Date().timeIntervalSince(dernierEnvoi) >= (enFond ? 10 : 1) else { return }
        dernierEnvoi = Date()
        let p: [String: Any] = [
            "t": (l.timestamp.timeIntervalSince1970 * 1000).rounded(), "la": l.coordinate.latitude, "ln": l.coordinate.longitude, "a": l.horizontalAccuracy,
            "z": l.verticalAccuracy > 0 ? l.altitude as Any : NSNull(), "za": l.verticalAccuracy > 0 ? l.verticalAccuracy as Any : NSNull(),
            "c": l.course >= 0 ? l.course as Any : NSNull(), "v": l.speed >= 0 ? l.speed as Any : NSNull()
        ]
        web.evaluateJavaScript("window.__carnetGps && window.__carnetGps.position(\(json(p)))")
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        if (error as? CLError)?.code == .locationUnknown { return } // iOS continue de chercher
        if (error as? CLError)?.code == .denied { erreurGps(1, "Localisation refusée.") } else { erreurGps(2, "Position indisponible.") }
    }
}

extension CarnetController: WKNavigationDelegate, WKDownloadDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.shouldPerformDownload { decisionHandler(.download); return }
        guard let u = action.request.url, action.targetFrame?.isMainFrame ?? true else { decisionHandler(.allow); return }
        let web = ["http", "https"].contains(u.scheme ?? "")
        if (web && u.host == adresse.host) || ["about", "blob", "data"].contains(u.scheme ?? "") { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        if web || ["tel", "sms", "mailto", "maps"].contains(u.scheme ?? "") { UIApplication.shared.open(u) }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let e = error as NSError
        if e.domain == "WebKitErrorDomain" || e.code == NSURLErrorCancelled { return }
        let a = UIAlertController(title: "Carnet d'Or ne s'ouvre pas", message: "Vérifie le réseau, puis réessaie.", preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Réessayer", style: .default) { [weak self] _ in self?.web.load(URLRequest(url: adresse)) })
        affiche(a) {}
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        suivi = false; unique = false; regleGps()
        webView.load(URLRequest(url: adresse))
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let dossier = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
        let u = dossier.appendingPathComponent((suggestedFilename as NSString).lastPathComponent)
        fichiers[ObjectIdentifier(download)] = u
        completionHandler(u)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let u = fichiers.removeValue(forKey: ObjectIdentifier(download)) else { return }
        affiche(UIActivityViewController(activityItems: [u], applicationActivities: nil)) {}
    }
}

extension CarnetController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = action.request.url, ["http", "https"].contains(u.scheme ?? "") { UIApplication.shared.open(u) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        affiche(a, sinon: completionHandler)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Annuler", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        affiche(a) { completionHandler(false) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Annuler", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { [weak a] _ in completionHandler(a?.textFields?.first?.text ?? "") })
        affiche(a) { completionHandler(nil) }
    }

    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host == adresse.host ? .grant : .deny) // iOS demande déjà l'accord la première fois
    }
}
