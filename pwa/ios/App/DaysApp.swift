import SwiftUI
import ActivityKit
import WebKit
import WidgetKit

@main
struct DaysApp: App {
    @Environment(\.scenePhase) private var scenePhase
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
            .onChange(of: scenePhase) { _, phase in
                if phase == .active { bridge.reportLive() }
            }
        }
    }
}

struct DaysView: UIViewRepresentable {
    let bridge: DaysBridge
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(bridge, name: "boxDays")
        configuration.userContentController.add(bridge, name: "boxLive")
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
        reportLive()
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


    private typealias Live = Activity<ChocolateActivity>
    private var updatingLive = false
    private var pendingUpdate: String?

    func reportLive(_ message: String = "") {
        guard loaded, let web, trusted(web.url) else { return }
        let id = Live.activities.first?.attributes.id ?? ""
        web.callAsyncJavaScript("window.boxLiveChange?.(id, message)",
            arguments: ["id": id, "message": message], in: nil, in: .page, completionHandler: nil)
    }

    /// Only a foreground tap on the explicit button may create an activity.
    /// Edits and logout may update or end an existing one, never restart it.
    private func live(_ command: String = "refresh") {
        if updatingLive {
            // A pending tap takes precedence over another background refresh.
            if command != "refresh" || pendingUpdate == nil { pendingUpdate = command }
            return
        }
        updatingLive = true
        Task { @MainActor in
            defer {
                updatingLive = false
                if let update = pendingUpdate {
                    pendingUpdate = nil
                    live(update)
                }
            }
            let snapshot = WidgetSnapshot.read()
            if command == "stop" {
                for activity in Live.activities { await activity.end(nil, dismissalPolicy: .immediate) }
                reportLive("实时活动已结束")
                return
            }
            if command == "refresh" {
                for activity in Live.activities {
                    guard let item = snapshot.items.first(where: { $0.id == activity.attributes.id }),
                          let content = ChocolateActivity.content(item) else {
                        await activity.end(nil, dismissalPolicy: .immediate)
                        continue
                    }
                    if activity.content.state != content.state || activity.content.staleDate != content.staleDate {
                        await activity.update(content)
                    }
                }
                reportLive()
                return
            }
            guard Countdown.validID(command),
                  let item = snapshot.items.first(where: { $0.id == command }),
                  let content = ChocolateActivity.content(item) else {
                reportLive("这份期待有变化，请重新选择。")
                return
            }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                reportLive("请在系统设置中为一盒日子允许实时活动。")
                return
            }
            do {
                let old = Live.activities
                _ = try Live.request(attributes: ChocolateActivity(id: item.id), content: content, pushType: nil)
                for activity in old { await activity.end(nil, dismissalPolicy: .immediate) }
                reportLive("已开启实时活动")
            } catch {
                reportLive("暂时无法开启实时活动，请检查系统设置后重试。")
            }
        }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              trusted(message.frameInfo.request.url), let raw = message.body as? String,
              raw.utf8.count <= 512_000 else { return }
        if message.name == "boxLive" {
            live(raw)
            return
        }
        guard message.name == "boxDays" else { return }
        do {
            if try WidgetSnapshot.replace(with: raw) {
                WidgetCenter.shared.reloadTimelines(ofKind: WidgetSnapshot.kind)
            }
            live()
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
