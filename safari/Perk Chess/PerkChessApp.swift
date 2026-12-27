import SafariServices
import SwiftUI

/// Safari extensions on macOS ship inside an app. This one has a single window
/// that shows whether the extension is on and links to the setting that controls it.
@main
struct PerkChessApp: App {
    @NSApplicationDelegateAdaptor private var appDelegate: AppDelegate

    var body: some Scene {
        Window("Perk Chess", id: "main") {
            ExtensionStatusView()
        }
        .windowResizability(.contentSize)
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}

struct ExtensionStatusView: View {
    /// Must match PRODUCT_BUNDLE_IDENTIFIER of the "Perk Chess Extension" target.
    private static let extensionIdentifier = "io.github.zekeey.perk-chess.Extension"

    /// Nil until Safari answers, and when Safari does not know the extension,
    /// which is the case for an unsigned build until unsigned extensions are allowed.
    @State private var isEnabled: Bool?
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        VStack(spacing: 16) {
            Image(nsImage: NSApplication.shared.applicationIconImage)
                .resizable()
                .frame(width: 96, height: 96)
                .accessibilityHidden(true)
            Text(message)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
            Button("Open Safari Extension Settings…", action: openSafariSettings)
            Link("Go to lichess.org", destination: URL(string: "https://lichess.org")!)
        }
        .padding(32)
        .frame(width: 380)
        // The user switches to Safari and back, so check again on every return.
        .task(id: scenePhase) { await refresh() }
    }

    private var message: String {
        switch isEnabled {
        case true?:
            "Perk Chess is on. Open lichess.org in Safari and allow the extension on that site."
        case false?:
            "Perk Chess is off. Turn it on in the Extensions section of Safari Settings."
        case nil:
            "Safari has not loaded Perk Chess yet. If you built it yourself, first choose Allow Unsigned Extensions in Safari’s developer settings."
        }
    }

    private func refresh() async {
        let state = try? await SFSafariExtensionManager.stateOfSafariExtension(
            withIdentifier: Self.extensionIdentifier
        )
        isEnabled = state?.isEnabled
    }

    private func openSafariSettings() {
        SFSafariApplication.showPreferencesForExtension(withIdentifier: Self.extensionIdentifier) { error in
            if let error {
                NSLog("Could not open Safari settings: %@", error.localizedDescription)
            }
        }
    }
}
