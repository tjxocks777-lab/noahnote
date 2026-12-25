import ActivityKit
import SwiftUI
import WidgetKit

@main
struct NoahWidgets: WidgetBundle { var body: some Widget { StudyTimerWidget() } }

private let ink = Color(red: 0.137, green: 0.129, blue: 0.114)
private let soft = Color(red: 0.46, green: 0.42, blue: 0.36)
private let butter = Color(red: 1, green: 0.867, blue: 0.51)
private let deep = Color(red: 0.984, green: 0.816, blue: 0.373)
private let pink = Color(red: 0.969, green: 0.812, blue: 0.827)
private let paper = Color(red: 1, green: 0.98, blue: 0.941)

struct StudyTimerWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: StudyTimer.self) { c in
            LockTimer(id: c.attributes.id, s: c.state, done: finished(c))
                .activityBackgroundTint(paper)
                .activitySystemActionForegroundColor(ink)
                .widgetURL(URL(string: "noahnote://timer"))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Clock(s: c.state, done: finished(c), line: .white).frame(width: 58, height: 62) }
                DynamicIslandExpandedRegion(.center) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(c.state.title).font(.custom("NanumPen-Regular", size: 24)).lineLimit(1).minimumScaleFactor(0.6)
                        Left(s: c.state, done: finished(c)).font(.system(size: 24, weight: .bold))
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
                DynamicIslandExpandedRegion(.bottom) { Buttons(id: c.attributes.id, s: c.state, done: finished(c)) }
            } compactLeading: {
                Image(systemName: c.state.pausedAt == nil ? "alarm.fill" : "pause.fill").foregroundStyle(butter)
            } compactTrailing: {
                Left(s: c.state, done: finished(c)).font(.system(size: 14, weight: .semibold)).foregroundStyle(butter).frame(maxWidth: 52)
            } minimal: {
                Image(systemName: "alarm.fill").foregroundStyle(butter)
            }.widgetURL(URL(string: "noahnote://timer")).keylineTint(butter)
        }
    }
    private func finished(_ c: ActivityViewContext<StudyTimer>) -> Bool {
        !c.state.open && c.state.pausedAt == nil && (c.isStale || Date() >= c.state.end)
    }
}

struct LockTimer: View {
    let id: String, s: StudyTimer.ContentState, done: Bool
    var body: some View {
        HStack(spacing: 14) {
            Clock(s: s, done: done, line: ink).frame(width: 122, height: 132)
            VStack(alignment: .leading, spacing: 0) {
                Text(done ? "목표를 채웠어요" : "오늘의 목표").font(.system(size: 13)).foregroundStyle(soft)
                Text(s.title).font(.custom("NanumPen-Regular", size: 29)).lineLimit(1).minimumScaleFactor(0.55)
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    // 스스로 움직이는 숫자는 남는 폭을 다 차지해서, 설명은 앞에 붙인다
                    if !done { Text(s.pausedAt != nil ? "쉬는 중" : s.open ? "공부한 시간" : "남은 시간").font(.system(size: 14)).foregroundStyle(soft).fixedSize() }
                    Left(s: s, done: done).font(.system(size: 28, weight: .bold))
                }.padding(.bottom, 7)
                Buttons(id: id, s: s, done: done)
            }
        }
        .foregroundStyle(ink).padding(.leading, 12).padding(.trailing, 16).padding(.vertical, 12)
        .environment(\.colorScheme, .light)
    }
}

/// 남은 시간. 이어서 하는 중에는 공부한 시간이 올라간다.
struct Left: View {
    let s: StudyTimer.ContentState, done: Bool
    var body: some View {
        Group {
            if done { Text(Duration.seconds(s.goal), format: .units(allowed: [.hours, .minutes], width: .abbreviated)) }
            else if s.open { Text(timerInterval: s.start...s.start.addingTimeInterval(86400), pauseTime: s.pausedAt, countsDown: false) }
            else { Text(timerInterval: s.start...s.end, pauseTime: s.pausedAt, countsDown: true) }
        }.monospacedDigit().lineLimit(1).multilineTextAlignment(.leading)
    }
}

struct Buttons: View {
    let id: String, s: StudyTimer.ContentState, done: Bool
    var body: some View {
        HStack(spacing: 7) {
            if !done {
                Button(intent: ToggleTimer(timer: id)) { chip(s.pausedAt == nil ? "잠깐 멈춤" : "이어서 하기", Color(red: 0.94, green: 0.91, blue: 0.847)) }.buttonStyle(.plain)
            }
            // 끝낼 때는 사진을 찍을 수도 있어서 앱의 타이머를 연다
            Link(destination: URL(string: "noahnote://timer")!) { chip("끝내기", butter) }
        }
    }
    private func chip(_ t: String, _ c: Color) -> some View {
        Text(t).font(.system(size: 14, weight: .semibold)).foregroundStyle(ink).frame(maxWidth: .infinity).padding(.vertical, 7).background(c, in: RoundedRectangle(cornerRadius: 10))
    }
}

/// 앱의 탁상시계. 잠금화면에서는 그림이 스스로 움직일 수 없어서, 찬 시간은 폰이 움직여 주는 고리로 보여 준다.
struct Clock: View {
    let s: StudyTimer.ContentState, done: Bool, line: Color
    var body: some View {
        GeometryReader { g in
            let k = min(g.size.width / 180, g.size.height / 195)
            ZStack {
                Canvas { c, _ in
                    c.scaleBy(x: k, y: k)
                    let st = StrokeStyle(lineWidth: 4.5, lineCap: .round, lineJoin: .round)
                    func ln(_ a: CGPoint, _ b: CGPoint, _ w: CGFloat = 4.5) { var p = Path(); p.move(to: a); p.addLine(to: b); c.stroke(p, with: .color(line), style: .init(lineWidth: w, lineCap: .round)) }
                    ln(.init(x: 52, y: 165), .init(x: 40, y: 186)); ln(.init(x: 128, y: 165), .init(x: 140, y: 186)); ln(.init(x: 90, y: 32), .init(x: 90, y: 18))
                    let knob = Path(roundedRect: .init(x: 77, y: 4, width: 26, height: 13), cornerRadius: 5)
                    c.fill(knob, with: .color(butter)); c.stroke(knob, with: .color(line), style: st)
                    for d in [-1.0, 1.0] {
                        var e = Path(); e.addArc(center: .init(x: 0, y: 4), radius: 25, startAngle: .degrees(180), endAngle: .degrees(360), clockwise: false); e.closeSubpath()
                        let p = e.applying(CGAffineTransform(translationX: 90 + d * 53, y: 41).rotated(by: d * 0.72))
                        c.fill(p, with: .color(pink)); c.stroke(p, with: .color(line), style: st)
                    }
                    func disc(_ r: CGFloat) -> Path { Path(ellipseIn: .init(x: 90 - r, y: 108 - r, width: r * 2, height: r * 2)) }
                    c.fill(disc(76), with: .color(butter)); c.stroke(disc(76), with: .color(line), style: st)
                    c.fill(disc(63), with: .color(paper)); c.stroke(disc(63), with: .color(line), style: st)
                    for i in 0..<12 {
                        let a = Double(i) * .pi / 6
                        c.stroke(Path { p in p.move(to: .init(x: 90 + 34 * sin(a), y: 108 - 34 * cos(a))); p.addLine(to: .init(x: 90 + 29 * sin(a), y: 108 - 29 * cos(a))) }, with: .color(ink), style: .init(lineWidth: 3, lineCap: .round))
                    }
                }
                ring.frame(width: 100 * k, height: 100 * k).position(x: 90 * k, y: 108 * k)
                Image(systemName: done ? "checkmark" : s.pausedAt == nil ? "book.fill" : "pause.fill")
                    .font(.system(size: 21 * k, weight: .bold)).foregroundStyle(ink).position(x: 90 * k, y: 108 * k)
            }
        }
    }
    @ViewBuilder private var ring: some View {
        if let p = s.pausedAt, !s.open { ProgressView(value: min(1, max(0, p.timeIntervalSince(s.start) / s.goal))) { EmptyView() }.progressViewStyle(.circular).tint(deep) }
        else if s.open || done { ProgressView(value: 1.0) { EmptyView() }.progressViewStyle(.circular).tint(deep) }
        else { ProgressView(timerInterval: s.start...s.end, countsDown: false, label: { EmptyView() }, currentValueLabel: { EmptyView() }).progressViewStyle(.circular).tint(deep) }
    }
}
