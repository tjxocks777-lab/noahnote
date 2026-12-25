import SwiftUI

@main
struct NoahNoteApp: App {
    @Environment(\.scenePhase) private var phase
    @StateObject private var web = WebHost()
    var body: some Scene {
        WindowGroup {
            WebScreen(web: web).ignoresSafeArea()
                .onOpenURL { if $0.host == "timer" { web.openTimer() } }
                .onChange(of: phase) { _, now in if now == .active { web.handOver() } }
        }
    }
}
