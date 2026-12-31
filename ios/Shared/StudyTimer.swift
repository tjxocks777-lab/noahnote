import ActivityKit
import AppIntents
import Foundation

/// 잠금화면에 떠 있는 공부 타이머 (v20261225-AG)
/// 시각만 넘기고 숫자와 고리는 폰이 스스로 움직인다. 앱이 잠들어 있어도 남은 시간이 맞는다.
struct StudyTimer: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var title: String
        /// 쉰 시간을 빼고 셈한 시작 시각
        var start: Date
        /// 목표 시간(초)
        var goal: Double
        var pausedAt: Date?
        /// 목표를 채운 뒤 이어서 하는 중
        var open = false

        var end: Date { start.addingTimeInterval(goal) }
        mutating func pause(at now: Date) { if pausedAt == nil { pausedAt = now } }
        mutating func resume(at now: Date) {
            guard let p = pausedAt else { return }
            start += now.timeIntervalSince(p)
            pausedAt = nil
        }
        var staleDate: Date? { pausedAt == nil && !open ? end : nil }
    }
    var id: String
}

/// 잠금화면에서 누른 멈춤·이어하기. 웹 화면이 잠들어 있을 수 있어서 시각과 함께 적어 두고, 앱이 깨면 그대로 옮긴다.
enum TimerPresses {
    struct Press: Codable { var timer: String; var kind: String; var at: Double }
    private static let key = "noah-timer-presses"
    static func add(_ p: Press) { save(all() + [p]); NotificationCenter.default.post(name: .timerPressed, object: nil) }
    static func all() -> [Press] {
        (UserDefaults.standard.data(forKey: key)).flatMap { try? JSONDecoder().decode([Press].self, from: $0) } ?? []
    }
    /// 웹이 받았다고 답한 만큼만 지운다. 옮기는 사이에 누른 것은 남는다.
    static func drop(first n: Int) { save(Array(all().dropFirst(n))) }
    private static func save(_ a: [Press]) { UserDefaults.standard.set(try? JSONEncoder().encode(Array(a.suffix(50))), forKey: key) }
}
extension Notification.Name { static let timerPressed = Notification.Name("noah-timer-pressed") }

/// LiveActivityIntent 는 위젯이 아니라 앱 쪽에서 실행된다.
struct ToggleTimer: LiveActivityIntent {
    static var title: LocalizedStringResource = "공부 타이머 멈춤 · 이어하기"
    static var isDiscoverable = false
    @Parameter(title: "타이머") var timer: String
    init() {}
    init(timer: String) { self.timer = timer }

    func perform() async throws -> some IntentResult {
        guard let a = Activity<StudyTimer>.activities.first(where: { $0.attributes.id == timer }) else { return .result() }
        let now = Date()
        var s = a.content.state
        if s.pausedAt == nil && !s.open && now >= s.end { return .result() }
        let kind = s.pausedAt == nil ? "pause" : "resume"
        if kind == "pause" { s.pause(at: now) } else { s.resume(at: now) }
        TimerPresses.add(.init(timer: timer, kind: kind, at: now.timeIntervalSince1970 * 1000))
        await a.update(.init(state: s, staleDate: s.staleDate, relevanceScore: 100))
        return .result()
    }
}
