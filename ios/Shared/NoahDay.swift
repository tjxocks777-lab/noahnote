import Foundation

/// 홈 위젯에 보이는 하루 (v20261231-H). 웹(noah-word.js 의 dayCard)이 앞으로 7일 치를 만들어 넘긴다.
struct NoahDay: Codable, Hashable {
    struct Exam: Codable, Hashable { var name: String; var n: Int }
    struct Plan: Codable, Hashable { var book: String; var title: String; var time: String; var done: Bool; var todo: Bool }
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
    var dday: String? { exam.map { $0.n == 0 ? "D-DAY" : "D-\($0.n)" } }
    var studied: String {
        let h = minutes / 60, m = minutes % 60
        return h > 0 ? "\(h)시간" + (m > 0 ? " \(m)분" : "") : "\(m)분"
    }
}
