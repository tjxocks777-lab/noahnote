import ActivityKit
import Foundation

/// 잠금화면에 떠 있는 오늘 일정 (v20261231-K). 홈 위젯과 같은 줄을 아침부터 보여 준다.
/// 폰의 규칙으로 앱을 연 때부터 8시간까지 새로 고칠 수 있고, 길어야 12시간 뒤에는 사라진다. 앱을 열 때마다 다시 띄운다.
struct DaySchedule: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var date: String, dday: String?, studied: String?
        var plans: [NoahDay.Plan]
        var more: Int
    }
    var day: String
    static let most = 10

    static func state(_ d: NoahDay, at now: Int) -> ContentState {
        let rows = d.rows(most, at: now).map { p in var p = p; p.title = String(p.title.prefix(24)); p.book = ""; return p }
        return .init(date: d.date, dday: d.dday, studied: d.minutes > 0 ? d.studied : nil, plans: rows, more: d.plans.count - rows.count)
    }

    private static let key = "noah-day-card"
    /// 오늘 일정이 있으면 띄우거나 고친다. 손으로 밀어서 지웠으면 그날은 다시 띄우지 않는다.
    @MainActor static func refresh() async {
        let now = Date(), cal = Calendar(identifier: .gregorian), today = cal.startOfDay(for: now), live = Activity<DaySchedule>.activities
        guard let d = NoahDay.all().first(where: { $0.starts == today }), !d.plans.isEmpty, let end = cal.date(byAdding: .day, value: 1, to: today) else {
            for a in live { await a.end(nil, dismissalPolicy: .immediate) }
            return
        }
        let content = ActivityContent(state: state(d, at: cal.dateComponents([.minute], from: today, to: now).minute ?? 0), staleDate: end, relevanceScore: 10)
        let last = UserDefaults.standard.dictionary(forKey: key), began = last?["at"] as? Date ?? .distantPast, same = last?["day"] as? String == d.day
        let on = live.first { $0.attributes.day == d.day && ($0.activityState == .active || $0.activityState == .stale) }
        if let on, now.timeIntervalSince(began) < 3600 { await on.update(content); return }
        if on == nil, same, now.timeIntervalSince(began) < 8 * 3600 { return }
        // 띄운 지 한 시간이 넘었으면 새로 띄워서 남은 시간을 다시 채운다
        for a in live { await a.end(nil, dismissalPolicy: .immediate) }
        guard ActivityAuthorizationInfo().areActivitiesEnabled, (try? Activity.request(attributes: DaySchedule(day: d.day), content: content)) != nil else { return }
        UserDefaults.standard.set(["day": d.day, "at": now], forKey: key)
    }
}
