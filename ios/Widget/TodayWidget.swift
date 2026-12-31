import SwiftUI
import WidgetKit

/// 홈 위젯 (v20261231-H): 작은 것은 노아의 오늘 한마디, 넓은 것은 오늘 할 일까지, 잠금화면은 한 줄과 남은 날.
struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoahDay.kind, provider: TodayProvider()) { TodayView(day: $0.day, state: $0.state) }
            .configurationDisplayName("노아의 오늘")
            .description("오늘 먼저 할 것과 할 일을 보여 줘요.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
            .contentMarginsDisabled()
    }
}

struct TodayEntry: TimelineEntry {
    enum State { case ready, empty, old }
    var date: Date, day: NoahDay?, state: State
}

struct TodayProvider: TimelineProvider {
    /// 위젯을 고르는 화면에서 보이는 예시
    static let sample = NoahDay(day: "", lead: "오늘은 이것부터.", say: "복습할 단어 12개부터 봐요", book: "토익", pose: "base", go: true, exam: .init(name: "토익", n: 12),
                                plans: [.init(book: "토익", title: "단어 60개 외우기", time: "19:00", done: false, todo: true), .init(book: "토익", title: "RC 모의고사", time: "20:30", done: false, todo: true), .init(book: "토익", title: "LC 파트 2", time: "", done: true, todo: true)],
                                done: 1, todo: 3, minutes: 80)
    func placeholder(in c: Context) -> TodayEntry { .init(date: .now, day: Self.sample, state: .ready) }
    func getSnapshot(in c: Context, completion: @escaping (TodayEntry) -> Void) {
        completion(c.isPreview && NoahDay.all().isEmpty ? placeholder(in: c) : entries().first!)
    }
    func getTimeline(in c: Context, completion: @escaping (Timeline<TodayEntry>) -> Void) { completion(.init(entries: entries(), policy: .never)) }

    /// 자정마다 그날 것으로 바뀐다. 적어 둔 날이 다 지나면 앱을 열어 달라고 한다.
    private func entries() -> [TodayEntry] {
        let now = Date(), cal = Calendar(identifier: .gregorian), today = cal.startOfDay(for: now), all = NoahDay.all()
        if all.isEmpty { return [.init(date: now, day: nil, state: .empty)] }
        var out = all.compactMap { d in d.starts.flatMap { $0 >= today ? TodayEntry(date: max($0, now), day: d, state: .ready) : nil } }
        if let last = all.last?.starts, let end = cal.date(byAdding: .day, value: 1, to: last) { out.append(.init(date: max(end, now), day: nil, state: .old)) }
        return out.isEmpty ? [.init(date: now, day: nil, state: .old)] : out
    }
}

private let yellow = Color(red: 1, green: 0.875, blue: 0.522)
private let olive = Color(red: 0.361, green: 0.322, blue: 0.188)
private let line = Color(red: 0.902, green: 0.886, blue: 0.851)

struct TodayView: View {
    let day: NoahDay?, state: TodayEntry.State
    @Environment(\.widgetFamily) private var family
    var body: some View {
        switch family {
        case .accessoryInline: Text(day.map { [$0.dday, $0.say].compactMap { $0 }.joined(separator: " · ") } ?? talk.say)
        case .accessoryCircular: circle
        case .accessoryRectangular: strip
        case .systemMedium:
            HStack(spacing: 0) {
                Link(destination: to("word")) { Word(lead: talk.lead, say: talk.say, foot: foot, pose: talk.pose) }.frame(maxWidth: 148)
                Link(destination: to("plan", book: day?.plans.first?.book)) { Todo(day: day) }.frame(maxWidth: .infinity)
            }.containerBackground(paper, for: .widget).environment(\.colorScheme, .light)
        default:
            Word(lead: talk.lead, say: talk.say, foot: foot, pose: talk.pose).widgetURL(to("word"))
                .containerBackground(yellow, for: .widget).environment(\.colorScheme, .light)
        }
    }
    private var talk: (lead: String, say: String, pose: String) {
        if let d = day { return (d.lead, d.say, d.pose) }
        return state == .old ? ("오랜만이에요.", "앱을 열면 오늘 할 것을 골라 둘게요", "hi") : ("반가워요, 노아예요.", "앱에서 첫 공책을 만들어 주세요", "hi")
    }
    private var foot: String { day.map { $0.dday ?? $0.book } ?? "" }
    private func to(_ host: String, book: String? = nil) -> URL {
        var u = URLComponents(); u.scheme = "noahnote"; u.host = host
        if let book { u.queryItems = [.init(name: "book", value: book)] }
        return u.url!
    }
    private var circle: some View {
        ZStack {
            AccessoryWidgetBackground()
            if let e = day?.exam {
                VStack(spacing: 0) { Text("시험").font(.system(size: 11)); Text(e.n == 0 ? "오늘" : "\(e.n)일").font(.system(size: 18, weight: .bold)).minimumScaleFactor(0.6).lineLimit(1) }.padding(4)
            } else if let d = day, d.todo > 0 {
                VStack(spacing: 0) { Text("할 일").font(.system(size: 11)); Text("\(d.done)/\(d.todo)").font(.system(size: 18, weight: .bold)).minimumScaleFactor(0.6).lineLimit(1) }.padding(4)
            } else { Image(systemName: "book.fill").font(.system(size: 20)) }
        }.widgetURL(to("word")).containerBackground(.clear, for: .widget)
    }
    private var strip: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text([day?.dday, day?.book].compactMap { $0?.isEmpty == false ? $0 : nil }.first.map { "노아노트 · " + $0 } ?? "노아노트").font(.system(size: 12)).opacity(0.75).lineLimit(1)
            Text(talk.say).font(.system(size: 16, weight: .bold)).lineLimit(2).minimumScaleFactor(0.8)
        }.frame(maxWidth: .infinity, alignment: .leading).widgetURL(to("word")).containerBackground(.clear, for: .widget)
    }
}

/// 낱말 가운데('9' 와 '개')에서 줄이 바뀌지 않게, 띄어쓰기로만 나뉘도록 글자 사이를 붙인다
private func whole(_ t: String) -> String { t.split(separator: " ").map { $0.map(String.init).joined(separator: "\u{2060}") }.joined(separator: " ") }

/// 노아의 말. 첫 화면의 노란 테이프와 같은 색, 같은 말이다.
private struct Word: View {
    let lead: String, say: String, foot: String, pose: String
    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            yellow
            // 작은 폰에서도 모자가 글에 닿지 않게 위젯 높이에 맞춘다
            GeometryReader { g in
                Image("noah-" + (["base", "hi", "write", "think", "star"].contains(pose) ? pose : "base")).resizable().scaledToFit().frame(width: g.size.height * 0.44, height: g.size.height * 0.44)
                    .padding(6).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
            }
            VStack(alignment: .leading, spacing: 0) {
                if !lead.isEmpty { Text(lead).font(.system(size: 12, weight: .medium)).foregroundStyle(olive).lineLimit(1).minimumScaleFactor(0.8) }
                Text(whole(say)).accessibilityLabel(say).font(.system(size: 17, weight: .bold)).foregroundStyle(ink).lineSpacing(2).lineLimit(3).minimumScaleFactor(0.75).padding(.top, 3)
                Spacer(minLength: 0)
                if !foot.isEmpty { Text(foot).font(.system(size: 14, weight: .bold)).foregroundStyle(ink).lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth: 62, alignment: .leading) }
            }.padding(15).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

/// 오늘 할 일 세 줄과 공부한 시간
private struct Todo: View {
    let day: NoahDay?
    private var plans: [NoahDay.Plan] { day?.plans ?? [] }
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("오늘 할 일").font(.system(size: 12, weight: .medium)).foregroundStyle(soft)
                Spacer(minLength: 4)
                if let d = day, d.todo > 0 { Text("\(d.done)/\(d.todo)").font(.system(size: 12, weight: .bold)).foregroundStyle(ink) }
            }.padding(.bottom, 4)
            if plans.isEmpty {
                Text("아직 적은 할 일이 없어요").font(.system(size: 14)).foregroundStyle(ink).padding(.top, 6)
                Text("눌러서 계획 세우기").font(.system(size: 12)).foregroundStyle(soft).padding(.top, 3)
            }
            ForEach(Array(plans.prefix(3).enumerated()), id: \.offset) { _, p in
                HStack(spacing: 7) {
                    mark(p).frame(width: 14, height: 14)
                    // 좁은 폰에서는 시각을 빼고 할 일 이름을 다 보여 준다
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 4) {
                            name(p).fixedSize()
                            Spacer(minLength: 2)
                            if !p.time.isEmpty { Text(p.time).font(.system(size: 12)).monospacedDigit().foregroundStyle(soft).fixedSize() }
                        }
                        name(p).frame(maxWidth: .infinity, alignment: .leading)
                    }
                }.frame(height: 25)
            }
            Spacer(minLength: 0)
            if let d = day, d.minutes > 0 { Text("오늘 \(d.studied) 공부").font(.system(size: 12)).foregroundStyle(soft).lineLimit(1) }
        }.padding(.vertical, 15).padding(.horizontal, 14).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).background(paper)
    }
    private func name(_ p: NoahDay.Plan) -> some View { Text(p.title).font(.system(size: 14, weight: .medium)).foregroundStyle(p.done ? soft : ink).lineLimit(1) }
    @ViewBuilder private func mark(_ p: NoahDay.Plan) -> some View {
        if !p.todo { Circle().fill(line).frame(width: 7, height: 7) }
        else {
            RoundedRectangle(cornerRadius: 3).fill(p.done ? yellow : .clear).overlay(RoundedRectangle(cornerRadius: 3).stroke(ink.opacity(p.done ? 0.35 : 0.8), lineWidth: 1.3))
                .overlay { if p.done { Image(systemName: "checkmark").font(.system(size: 8, weight: .heavy)).foregroundStyle(ink) } }
        }
    }
}
