import Foundation

/// The principal class Safari requires for a web extension's native half.
///
/// Perk Chess runs entirely in JavaScript and never calls
/// `browser.runtime.sendNativeMessage`, so any request is completed with no reply.
final class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        context.completeRequest(returningItems: nil, completionHandler: nil)
    }
}
