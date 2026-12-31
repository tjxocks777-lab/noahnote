import ActivityKit
import SwiftUI
import WidgetKit

/// 홈 위젯 (v20261231-J): 작은 것은 노아의 오늘 한마디, 넓은 것과 큰 것은 오늘 일지의 일정을 아침부터, 잠금화면은 지금 일정과 다음 일정.
struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: NoahDay.kind, provider: TodayProvider()) { TodayView(day: $0.day, state: $0.state, now: $0.minute) }
            .configurationDisplayName("노아의 오늘")
            .description("오늘 일정과 먼저 할 것을 보여 줘요.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryCircular, .accessoryInline])
            .contentMarginsDisabled()
    }
}

struct TodayEntry: TimelineEntry {
    enum State { case ready, empty, old }
    var date: Date, day: NoahDay?, state: State
    var minute: Int { let c = Calendar(identifier: .gregorian).dateComponents([.hour, .minute], from: date); return (c.hour ?? 0) * 60 + (c.minute ?? 0) }
}

struct TodayProvider: TimelineProvider {
    /// 위젯을 고르는 화면에서 보이는 예시
    static let sample = NoahDay(day: "", lead: "오늘은 이것부터.", say: "복습할 단어 12개부터 봐요", book: "토익", pose: "base", go: true, exam: .init(name: "토익", n: 12),
                                plans: [row("아침 운동", 420, 460, "#dccff5", routine: true), row("LC 파트 2", 540, 600, "#b2ccf1", done: true), row("단어 60개 외우기", 780, 840, "#f8dd90"), row("RC 모의고사", 930, 990, "#b2ccf1"), row("오답 다시 보기", 1200, 1260, "#ccbef0")],
                                done: 1, todo: 4, minutes: 80)
    private static func row(_ t: String, _ a: Int, _ b: Int, _ pen: String, routine: Bool = false, done: Bool = false) -> NoahDay.Plan { .init(book: "토익", title: t, a: a, b: b, pen: pen, routine: routine, check: !routine, done: done) }
    func placeholder(in c: Context) -> TodayEntry { .init(date: .now, day: Self.sample, state: .ready) }
    func getSnapshot(in c: Context, completion: @escaping (TodayEntry) -> Void) {
        completion(c.isPreview && NoahDay.all().isEmpty ? placeholder(in: c) : entries().first!)
    }
    func getTimeline(in c: Context, completion: @escaping (Timeline<TodayEntry>) -> Void) { completion(.init(entries: entries(), policy: .never)) }

    /// 자정마다 그날 것으로 바뀌고, 오늘과 내일은 일정이 시작하고 끝날 때마다 지금 할 줄이 바뀐다. 적어 둔 날이 다 지나면 앱을 열어 달라고 한다.
    private func entries() -> [TodayEntry] {
        let now = Date(), cal = Calendar(identifier: .gregorian), today = cal.startOfDay(for: now), all = NoahDay.all()
        if all.isEmpty { return [.init(date: now, day: nil, state: .empty)] }
        var out = all.flatMap { d -> [TodayEntry] in
            guard let at = d.starts, at >= today, let days = cal.dateComponents([.day], from: today, to: at).day else { return [] }
            let marks = days < 2 ? Set(d.plans.flatMap { [$0.a, $0.b] }.compactMap { $0 }.filter { $0 < 1440 }).sorted().compactMap { cal.date(byAdding: .minute, value: $0, to: at) }.filter { $0 > now } : []
            return ([max(at, now)] + marks).map { TodayEntry(date: $0, day: d, state: .ready) }
        }
        if let last = all.last?.starts, let end = cal.date(byAdding: .day, value: 1, to: last) { out.append(.init(date: max(end, now), day: nil, state: .old)) }
        return out.isEmpty ? [.init(date: now, day: nil, state: .old)] : out
    }
}

private let yellow = Color(red: 1, green: 0.875, blue: 0.522)
private let olive = Color(red: 0.361, green: 0.322, blue: 0.188)

struct TodayView: View {
    let day: NoahDay?, state: TodayEntry.State, now: Int
    @Environment(\.widgetFamily) private var family
    var body: some View {
        switch family {
        case .accessoryInline: Text(next.first.map { ($0.clock + " " + $0.title).trimmingCharacters(in: .whitespaces) } ?? talk.say)
        case .accessoryCircular: circle
        case .accessoryRectangular: strip
        case .systemMedium:
            HStack(spacing: 0) {
                Page(day: day, state: state).frame(width: 92)
                Rows(day: day, now: now).padding(.vertical, 13).padding(.horizontal, 12)
            }.widgetURL(to("plan", book: day?.plans.first { !$0.routine }?.book)).containerBackground(paper, for: .widget).environment(\.colorScheme, .light)
        case .systemLarge:
            VStack(spacing: 0) {
                Link(destination: to("word")) { Word(lead: talk.lead, say: talk.say, foot: "", pose: talk.pose) }.frame(height: 76)
                Link(destination: to("plan", book: day?.plans.first { !$0.routine }?.book)) {
                    VStack(spacing: 6) {
                        HStack(spacing: 8) {
                            Text(day?.date ?? "오늘 일정").font(.system(size: 16, weight: .bold)).foregroundStyle(ink)
                            if let d = day?.dday { Text(d).font(.system(size: 12, weight: .bold)).foregroundStyle(ink).padding(.horizontal, 6).padding(.vertical, 2).background(yellow) }
                            Spacer(minLength: 4)
                            if let d = day, d.minutes > 0 { Text("\(d.studied) 공부").font(.system(size: 12)).foregroundStyle(soft) }
                        }
                        Rows(day: day, now: now)
                    }.padding(.top, 11).padding(.bottom, 13).padding(.horizontal, 16)
                }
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
    private var next: [NoahDay.Plan] { day?.ahead(3, at: now) ?? [] }
    private var strip: some View {
        VStack(alignment: .leading, spacing: 2) {
            if next.isEmpty {
                Text("노아노트").font(.system(size: 12)).opacity(0.75)
                Text(talk.say).font(.system(size: 16, weight: .bold)).lineLimit(2).minimumScaleFactor(0.8)
            }
            ForEach(Array(next.enumerated()), id: \.offset) { i, p in
                let on = (p.a ?? 1441) <= now
                HStack(spacing: 5) {
                    // 지금 하는 일정에는 막대를 세우고, 다음 일정은 조금 옅게 둔다
                    RoundedRectangle(cornerRadius: 1).frame(width: 2.5, height: 15).opacity(on ? 1 : 0.35)
                    if !p.clock.isEmpty { Text(p.clock).monospacedDigit().fixedSize() }
                    Text(p.title).lineLimit(1)
                }.font(.system(size: 15, weight: i == 0 ? .bold : .medium)).opacity(i == 0 ? 1 : 0.8)
            }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).widgetURL(to(next.isEmpty ? "word" : "plan", book: next.first { !$0.routine }?.book)).containerBackground(.clear, for: .widget)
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
                let side = g.size.height < 100 ? g.size.height * 0.86 : g.size.height * 0.44
                Image("noah-" + (["base", "hi", "write", "think", "star"].contains(pose) ? pose : "base")).resizable().scaledToFit().frame(width: side, height: side)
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

/// 넓은 위젯의 왼쪽: 일지처럼 큰 날짜와 시험까지 남은 날
private struct Page: View {
    let day: NoahDay?, state: TodayEntry.State
    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            yellow
            Image("noah-" + (day.map { $0.pose == "base" ? "write" : $0.pose } ?? "hi")).resizable().scaledToFit().frame(width: 60, height: 60).padding(6)
            VStack(alignment: .leading, spacing: 0) {
                if let d = day {
                    Text(d.number).font(.system(size: 34, weight: .regular, design: .serif)).foregroundStyle(ink)
                    Text(d.weekday).font(.system(size: 12, weight: .medium)).foregroundStyle(olive)
                    if let x = d.dday { Text(x).font(.system(size: 14, weight: .bold)).foregroundStyle(ink).padding(.top, 3) }
                }
            }.padding(.top, 11).padding(.leading, 14).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

/// 일지의 줄: 왼쪽에 시각, 오른쪽에 가로로 칠한 형광펜과 이름, 끝에 체크칸
private struct Rows: View {
    let day: NoahDay?, now: Int
    var body: some View {
        GeometryReader { g in
            // 하루가 아침부터 다 들어가게, 일정이 많으면 줄 간격을 조금 좁힌다
            let h = g.size.height + 3, n = max(1, Int(h / 20)), list = day?.rows(n, at: now) ?? [], step = min(26, max(20, h / CGFloat(max(1, list.count))))
            VStack(alignment: .leading, spacing: 3) {
                if list.isEmpty {
                    Text(day == nil ? "앱을 열면 오늘 일정이 나와요" : "아직 적은 일정이 없어요").font(.system(size: 14, weight: .medium)).foregroundStyle(ink)
                    if day != nil { Text("눌러서 계획 세우기").font(.system(size: 12)).foregroundStyle(soft) }
                }
                ForEach(Array(list.enumerated()), id: \.offset) { _, p in PlanRow(p: p, on: !p.done && (p.a ?? 1441) <= now && now < (p.b ?? 0)).frame(height: step - 3) }
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

struct PlanRow: View {
    let p: NoahDay.Plan, on: Bool
    var body: some View {
        HStack(spacing: 6) {
            Text(p.clock).font(.system(size: 12, weight: on ? .bold : .regular)).monospacedDigit().foregroundStyle(on ? ink : soft).fixedSize().frame(width: 37, alignment: .leading)
            HStack(spacing: 4) {
                Text(p.title).font(.system(size: 14, weight: on ? .bold : .medium)).foregroundStyle(ink).lineLimit(1).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
                if p.check || p.done { box(p.done) }
            }.padding(.leading, 7).padding(.trailing, 5).frame(maxHeight: .infinity)
                // 일지처럼 계획은 연하게, 다 한 일은 같은 색을 조금 더 진하게
                .background(pen(p.pen).opacity(p.done ? 0.95 : p.routine ? 0.6 : 0.42))
        }
    }
    private func box(_ done: Bool) -> some View {
        RoundedRectangle(cornerRadius: 2).stroke(ink.opacity(done ? 0 : 0.55), lineWidth: 1.2).frame(width: 13, height: 13)
            .overlay { if done { Image(systemName: "checkmark").font(.system(size: 12, weight: .heavy)).foregroundStyle(ink) } }
    }
    private func pen(_ s: String) -> Color {
        guard s.count == 7, let v = Int(s.dropFirst(), radix: 16) else { return yellow }
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

/// 잠금화면의 오늘 일정 카드. 다섯 개까지는 한 칸에, 더 많으면 두 칸으로 나눠 하루를 다 보여 준다.
struct DayCardWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DaySchedule.self) { c in
            DayCard(s: c.state, old: c.isStale).activityBackgroundTint(paper).activitySystemActionForegroundColor(ink).widgetURL(URL(string: "noahnote://plan"))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 4) {
                        ForEach(Array(c.state.plans.filter { !$0.done }.prefix(3).enumerated()), id: \.offset) { _, p in
                            HStack(spacing: 8) { Text(p.clock).monospacedDigit().foregroundStyle(butter); Text(p.title).lineLimit(1) }.font(.system(size: 14, weight: .medium))
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
            } compactLeading: { Image(systemName: "book.fill").foregroundStyle(butter)
            } compactTrailing: { Text("오늘 일정").font(.system(size: 12, weight: .semibold)).foregroundStyle(butter)
            } minimal: { Image(systemName: "book.fill").foregroundStyle(butter) }
            .widgetURL(URL(string: "noahnote://plan")).keylineTint(butter)
        }
    }
}

struct DayCard: View {
    let s: DaySchedule.ContentState, old: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 7) {
                Text(s.date).font(.system(size: 14, weight: .bold))
                if let d = s.dday { Text(d).font(.system(size: 12, weight: .bold)).padding(.horizontal, 5).padding(.vertical, 1).background(yellow) }
                Spacer(minLength: 4)
                Text(old ? "앱을 열면 오늘 일정으로 바뀌어요" : s.more > 0 ? "\(s.more)개 더 있어요" : s.studied.map { $0 + " 공부" } ?? "").font(.system(size: 12)).foregroundStyle(soft).lineLimit(1)
            }
            let two = s.plans.count > 5, half = two ? (s.plans.count + 1) / 2 : s.plans.count
            HStack(alignment: .top, spacing: 10) {
                column(s.plans.prefix(half))
                if two { column(s.plans.dropFirst(half)) }
            }
        }.foregroundStyle(ink).padding(.horizontal, 14).padding(.vertical, 11).environment(\.colorScheme, .light)
    }
    private func column(_ l: ArraySlice<NoahDay.Plan>) -> some View {
        VStack(spacing: 3) { ForEach(Array(l.enumerated()), id: \.offset) { _, p in PlanRow(p: p, on: false).frame(height: 20) } }.frame(maxWidth: .infinity)
    }
}
