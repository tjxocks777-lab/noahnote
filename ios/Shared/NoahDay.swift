import Foundation

/// 홈 위젯에 보이는 하루 (v20261231-J). 웹(noah-word.js 의 dayCard)이 앞으로 7일 치를 만들어 넘긴다.
struct NoahDay: Codable, Hashable {
    struct Exam: Codable, Hashable { var name: String; var n: Int }
    /// 일지의 한 줄. a 와 b 는 자정부터 센 분이고, 시각을 안 정했으면 비어 있다.
    struct Plan: Codable, Hashable {
        var book: String, title: String, a: Int?, b: Int?, pen: String, routine: Bool, check: Bool, done: Bool
        var clock: String { a.map { String(format: "%02d:%02d", $0 / 60, $0 % 60) } ?? "" }
    }
    var day: String
    var lead: String, say: String, book: String, pose: String, go: Bool
    var exam: Exam?
    var plans: [Plan]
    var done: Int, todo: Int, minutes: Int

    static let kind = "NoahToday"
    private static let key = "noah-days"
    private static var store: UserDefaults? { UserDefaults(suiteName: "group.app.noahnote") }

    /// 달라졌을 때만 적고 true 를 돌려준다
    static func keep(_ json: Data) -> Bool {
        guard let store, store.data(forKey: key) != json else { return false }
        store.set(json, forKey: key); return true
    }
    static func all() -> [NoahDay] { store?.data(forKey: key).flatMap { try? JSONDecoder().decode([NoahDay].self, from: $0) } ?? [] }

    /// 그날이 시작되는 때(폰의 시간대)
    var starts: Date? {
        let p = day.split(separator: "-").compactMap { Int($0) }; guard p.count == 3 else { return nil }
        return Calendar(identifier: .gregorian).date(from: DateComponents(year: p[0], month: p[1], day: p[2]))
    }
    /// 줄이 모자라면 지나간 일정부터 밀어 올린다. 다 들어가면 늘 아침부터 보인다.
    func rows(_ n: Int, at now: Int) -> [Plan] {
        guard plans.count > n else { return plans }
        let first = plans.firstIndex { ($0.b ?? 1441) > now } ?? 0
        return Array(plans[min(first, plans.count - n)...].prefix(n))
    }
    /// 잠금화면에 보일 줄: 지금 하는 것과 다음 것들. 시각이 있는 것이 다 지나면 남은 할 일을 보인다.
    func ahead(_ n: Int, at now: Int) -> [Plan] {
        let timed = plans.filter { !$0.done && $0.a != nil && ($0.b ?? 0) > now }
        return Array((timed.isEmpty ? plans.filter { $0.check && !$0.done && $0.a == nil } : timed).prefix(n))
    }
    private func show(_ f: String) -> String {
        guard let d = starts else { return "" }
        let x = DateFormatter(); x.calendar = Calendar(identifier: .gregorian); x.locale = Locale(identifier: "ko_KR"); x.dateFormat = f
        return x.string(from: d)
    }
    var number: String { show("d") }
    var weekday: String { show("EEEE") }
    var date: String { show("M월 d일 EEEE") }
    var dday: String? { exam.map { $0.n == 0 ? "D-DAY" : "D-\($0.n)" } }
    var studied: String {
        let h = minutes / 60, m = minutes % 60
        return h > 0 ? "\(h)시간" + (m > 0 ? " \(m)분" : "") : "\(m)분"
    }
}
