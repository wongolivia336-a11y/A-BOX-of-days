import SwiftUI
import WebKit
import WidgetKit

@main
struct DaysApp: App {
    @StateObject private var bridge = DaysBridge()

    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 1, green: 0.996, blue: 0.98).ignoresSafeArea()
                DaysView(bridge: bridge).ignoresSafeArea(.container)
                if let message = bridge.error {
                    VStack(spacing: 18) {
                        Text(message).multilineTextAlignment(.center)
                        Button("重试") { bridge.start() }
                        Button("关闭") { bridge.error = nil }
                    }.padding(24).background(.regularMaterial, in: RoundedRectangle(cornerRadius: 22))
                        .padding(20)
                }
            }
            .onOpenURL { bridge.visit($0) }
        }
    }
}

struct DaysView: UIViewRepresentable {
    let bridge: DaysBridge
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(bridge, name: "boxDays")
        let web = WKWebView(frame: .zero, configuration: configuration)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.navigationDelegate = bridge
        web.uiDelegate = bridge
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        bridge.web = web
        bridge.start()
        return web
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

@MainActor
final class DaysBridge: NSObject, ObservableObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    @Published var error: String?
    weak var web: WKWebView?
    private var pending: String?
    private var loaded = false
    private let site: URL? = {
        guard let text = Bundle.main.object(forInfoDictionaryKey: "BoxSite") as? String,
              let url = URL(string: text), url.scheme == "https", url.host != nil,
              url.user == nil, url.password == nil else { return nil }
        return url
    }()
    private let local = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "public")

    func start() {
        if error != nil { error = nil }
        loaded = false
        if let site {
            web?.load(URLRequest(url: site))
        } else if let local {
            web?.loadFileURL(local, allowingReadAccessTo: local.deletingLastPathComponent())
        } else {
            error = "没有找到盒历资源，请检查 App 的 public 目录。"
        }
    }

    private func trusted(_ url: URL?) -> Bool {
        guard let url else { return false }
        if let site {
            return url.scheme == "https" && url.host == site.host && (url.port ?? 443) == (site.port ?? 443)
        }
        return url.isFileURL && url.standardizedFileURL.path == local?.standardizedFileURL.path
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.targetFrame?.isMainFrame == true && trusted(action.request.url) ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = trusted(webView.url)
        deliver()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError cause: Error) {
        if (cause as NSError).code != NSURLErrorCancelled { error = "暂时打不开盒历，请检查网络再试。" }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { start() }

    func visit(_ url: URL) {
        guard url.scheme == "boxofdays", url.host == "wish" else { return }
        let id = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard id.isEmpty || Countdown.validID(id) else { return }
        pending = id
        deliver()
    }

    private func deliver() {
        guard loaded, let web, let id = pending, trusted(web.url) else { return }
        pending = nil
        web.callAsyncJavaScript("window.openBoxWidget(id)", arguments: ["id": id],
                                in: nil, in: .page) { [weak self] result in
            if case .failure = result { self?.error = "请更新盒历后再打开小组件。" }
        }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "boxDays", message.frameInfo.isMainFrame,
              trusted(message.frameInfo.request.url), let raw = message.body as? String,
              raw.utf8.count <= 512_000 else { return }
        do {
            if try WidgetSnapshot.replace(with: raw) {
                WidgetCenter.shared.reloadTimelines(ofKind: WidgetSnapshot.kind)
            }
        } catch {
            self.error = "无法更新小组件。请检查 App 和扩展的 App Groups 设置。"
        }
    }

    // Preserve the calendar's confirmation before deleting a wish.
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard frame.isMainFrame, trusted(frame.request.url),
              let host = webView.window?.rootViewController, host.presentedViewController == nil else {
            completionHandler(false)
            return
        }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "取消", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "删除", style: .destructive) { _ in completionHandler(true) })
        host.present(alert, animated: true)
    }
}
