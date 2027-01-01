import SwiftUI
import Capacitor

/// Bridge view controller tuned for toddler kiosk-style full screen play:
/// status bar always hidden, and system gestures (Home, Notification Center,
/// Control Center) require a second deliberate swipe from the screen edge.
final class TepuQBridgeViewController: CAPBridgeViewController {

    override var prefersStatusBarHidden: Bool {
        return true
    }

    override func preferredScreenEdgesDeferringSystemGestures() -> UIRectEdge {
        return .all
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        TepuQBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
