// Integration tests: loads build/extension into WebKit's own web extension engine
// and drives it on a stand-in lichess page. Needs macOS 15.4 or newer.
//
// Run with `npm run test:webkit`. Pass --screenshots <dir> to save what it saw.

import AppKit
import WebKit

// MARK: - A browser with one window and one tab

@MainActor
final class Browser: NSObject, WKWebExtensionWindow, WKWebExtensionTab, WKWebExtensionControllerDelegate {
    let context: WKWebExtensionContext
    let webView: WKWebView
    private let controller: WKWebExtensionController
    private let window: NSWindow

    init(extensionAt url: URL) async throws {
        let webExtension = try await WKWebExtension(resourceBaseURL: url)
        context = WKWebExtensionContext(for: webExtension)

        // The user grants these in Safari; here they are granted up front. The test
        // keeps nothing on disk, which WebKit treats as private browsing.
        context.hasAccessToPrivateData = true
        for permission in webExtension.requestedPermissions {
            context.setPermissionStatus(.grantedExplicitly, for: permission)
        }
        for pattern in webExtension.allRequestedMatchPatterns {
            context.setPermissionStatus(.grantedExplicitly, for: pattern)
        }

        controller = WKWebExtensionController(configuration: .nonPersistent())
        let configuration = WKWebViewConfiguration()
        configuration.webExtensionController = controller
        configuration.websiteDataStore = .nonPersistent()

        let frame = NSRect(x: 0, y: 0, width: 1100, height: 800)
        webView = WKWebView(frame: frame, configuration: configuration)
        window = NSWindow(contentRect: frame, styleMask: [.titled], backing: .buffered, defer: false)
        window.contentView = webView
        super.init()

        controller.delegate = self
        try controller.load(context)
        controller.didOpenWindow(self)
        controller.didOpenTab(self)
        controller.didActivateTab(self, previousActiveTab: nil)
        controller.didFocusWindow(self)
    }

    func open(_ url: String, html: String) {
        webView.loadSimulatedRequest(URLRequest(url: URL(string: url)!), responseHTML: html)
    }

    func evaluate(_ script: String) async -> Any? {
        try? await webView.evaluateJavaScript(script)
    }

    /// Polls until the script returns true. Extension startup is asynchronous.
    func waitFor(_ script: String, timeout: TimeInterval = 5) async -> Bool {
        let deadline = Date(timeIntervalSinceNow: timeout)
        while Date() < deadline {
            if await evaluate(script) as? Bool == true { return true }
            try? await Task.sleep(for: .milliseconds(100))
        }
        return false
    }

    func saveScreenshot(to url: URL) async throws {
        let image = try await webView.takeSnapshot(configuration: nil)
        guard let tiff = image.tiffRepresentation,
              let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) else { return }
        try png.write(to: url)
    }

    // MARK: Extension window and tab

    func tabs(for context: WKWebExtensionContext) -> [any WKWebExtensionTab] { [self] }
    func activeTab(for context: WKWebExtensionContext) -> (any WKWebExtensionTab)? { self }
    func window(for context: WKWebExtensionContext) -> (any WKWebExtensionWindow)? { self }
    func webView(for context: WKWebExtensionContext) -> WKWebView? { webView }

    func webExtensionController(
        _ controller: WKWebExtensionController, openWindowsFor context: WKWebExtensionContext
    ) -> [any WKWebExtensionWindow] { [self] }

    func webExtensionController(
        _ controller: WKWebExtensionController, focusedWindowFor context: WKWebExtensionContext
    ) -> (any WKWebExtensionWindow)? { self }
}

// MARK: - Tests

@MainActor
final class Tests {
    private var failures = 0
    private let screenshots: URL?

    init(screenshots: URL?) { self.screenshots = screenshots }

    private func check(_ name: String, _ passed: Bool, _ detail: Any? = nil) {
        print("\(passed ? "ok  " : "FAIL") \(name)")
        if !passed {
            failures += 1
            if let detail { print("     got: \(detail)") }
        }
    }

    private func screenshot(_ name: String, _ browser: Browser) async {
        guard let screenshots else { return }
        try? await browser.saveScreenshot(to: screenshots.appending(path: "\(name).png"))
    }

    func run(extensionAt url: URL, page: String) async throws -> Int {
        let browser = try await Browser(extensionAt: url)
        let context = browser.context

        check("manifest has no errors", context.webExtension.errors.isEmpty, context.webExtension.errors)
        check("background page is not persistent", !context.webExtension.hasPersistentBackgroundContent)

        browser.open("https://lichess.org/", html: page)

        let started = await browser.waitFor(
            "document.querySelector('header #level-text')?.textContent === 'Level 1'", timeout: 15)
        check("XP bar appears in the header", started)
        // Everything below needs the content script, so do not wait for each to time out.
        guard started else { return failures }

        check("welcome modal opens on first run", await browser.waitFor(
            "document.querySelector('#hue-onboarding-modal')?.open === true"))
        await screenshot("1-welcome", browser)
        _ = await browser.evaluate("document.querySelector('#close-hue-onboarding-modal').click()")

        check("board is revealed with the hue filter", await browser.waitFor("""
            (() => { const s = getComputedStyle(document.querySelector('cg-board'));
              return s.visibility === 'visible' && s.filter.startsWith('hue-rotate'); })()
            """))
        let board = await browser.evaluate(
            "getComputedStyle(document.querySelector('cg-board'), '::before').backgroundImage") as? String
        check("board uses the extension's level 1 image",
              board?.contains("-extension://") == true && board?.contains("level-1.png") == true, board)
        await screenshot("2-board", browser)

        _ = await browser.evaluate("document.querySelector('#progress-bar-container').click()")
        check("perks modal opens from the XP bar", await browser.waitFor(
            "document.querySelector('#hue-chess-perks-modal')?.open === true"))
        check("all 12 perks are listed with icons that load", await browser.waitFor("""
            (() => { const icons = [...document.querySelectorAll('.perk-box img')];
              return icons.length === 12 && icons.every((i) => i.complete && i.naturalWidth > 0); })()
            """))
        let userSelect = await browser.evaluate(
            "getComputedStyle(document.querySelector('.perk-box')).webkitUserSelect")
        check("perk labels are not selectable", userSelect as? String == "none", userSelect)

        _ = await browser.evaluate("document.querySelector('.perk-box:not(.locked)').click()")
        check("choosing a perk shows it in the header", await browser.waitFor(
            "document.querySelectorAll('#active-perks-container img').length === 1"))
        await screenshot("3-perks", browser)

        _ = await browser.evaluate("document.querySelector('#close-perks-modal').click()")
        let closed = await browser.evaluate(
            "getComputedStyle(document.querySelector('#hue-chess-perks-modal')).display")
        check("closed modal stays hidden despite the page's dialog styles", closed as? String == "none", closed)

        context.performAction(for: browser)
        check("toolbar button opens the settings modal", await browser.waitFor(
            "document.querySelector('#hue-chess-settings-modal')?.open === true"))
        await screenshot("4-settings", browser)

        browser.open("https://lichess.org/training", html: page)
        check("the active perk is remembered on the next page", await browser.waitFor(
            "document.querySelectorAll('#active-perks-container img').length === 1"))
        let welcomed = await browser.evaluate("document.querySelector('#hue-onboarding-modal') === null")
        check("welcome modal is shown only once", welcomed as? Bool == true)

        browser.open("https://example.com/", html: page)
        try await Task.sleep(for: .seconds(1))
        let elsewhere = await browser.evaluate("document.querySelector('#hue-progress-bar') === null")
        check("nothing is added to other sites", elsewhere as? Bool == true)

        check("extension reported no runtime errors", context.errors.isEmpty, context.errors)
        return failures
    }
}

@main
struct Main {
    @MainActor
    static func main() {
        let arguments = CommandLine.arguments
        guard arguments.count >= 3 else {
            print("Usage: ExtensionTests <extension dir> <page.html> [--screenshots <dir>]")
            exit(64)
        }
        // WebKit crashes on a relative extension URL, so make directories absolute.
        let directory = { (path: String) in URL(filePath: path, directoryHint: .isDirectory).absoluteURL }
        let screenshots = arguments.firstIndex(of: "--screenshots").map { directory(arguments[$0 + 1]) }

        NSApplication.shared.setActivationPolicy(.prohibited)
        Task { @MainActor in
            do {
                let page = try String(contentsOfFile: arguments[2], encoding: .utf8)
                let failures = try await Tests(screenshots: screenshots)
                    .run(extensionAt: directory(arguments[1]), page: page)
                print(failures == 0 ? "All WebKit tests passed" : "\(failures) WebKit test(s) failed")
                exit(failures == 0 ? 0 : 1)
            } catch {
                print("FAIL could not load the extension: \(error)")
                exit(1)
            }
        }
        NSApplication.shared.run()
    }
}
