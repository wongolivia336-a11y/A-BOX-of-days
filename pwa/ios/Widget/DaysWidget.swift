import SwiftUI
import ActivityKit
import UIKit
import WidgetKit

struct DayEntry: TimelineEntry {
    let date: Date
    let item: Countdown?
    let calendar: Calendar
    var target: Date { item?.day(in: calendar) ?? calendar.startOfDay(for: date) }
    var days: Int { calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: target).day ?? 0 }
    var title: String { item?.title ?? "给未来留颗糖" }
    var status: String {
        guard let item else { return "选一天" }
        if days > 0 { return "还有 \(days) 天" }
        return item.isLetter ? (days == 0 ? "今天拆" : "等你拆") : "就在今天"
    }
    var dateText: String {
        let year = calendar.component(.year, from: target)
        let weekday = ["日","一","二","三","四","五","六"][calendar.component(.weekday, from: target) - 1]
        let prefix = year == calendar.component(.year, from: date) ? "" : "\(year)年"
        return "\(prefix)\(calendar.component(.month, from: target))月\(calendar.component(.day, from: target))日 · 周\(weekday)"
    }
    var url: URL? { URL(string: "boxofdays://wish/" + (item?.id ?? "")) }
    var accent: Color {
        switch item?.paper {
        case "sky": return Color(red: 0.31, green: 0.42, blue: 0.64)
        case "clover": return Color(red: 0.32, green: 0.46, blue: 0.28)
        default: return Color(red: 0.72, green: 0.30, blue: 0.41)
        }
    }
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> DayEntry {
        let calendar = WidgetSnapshot.calendar, now = Date()
        let target = calendar.date(byAdding: .day, value: 7, to: now) ?? now
        let day = String(format: "%04d-%02d-%02d", calendar.component(.year, from: target),
                         calendar.component(.month, from: target), calendar.component(.day, from: target))
        return DayEntry(date: now, item: Countdown(id: "showcase", date: day, title: "去听一场演出", paper: "rose"), calendar: calendar)
    }

    func getSnapshot(in context: Context, completion: @escaping (DayEntry) -> Void) {
        if context.isPreview { completion(placeholder(in: context)); return }
        let now = Date(), calendar = WidgetSnapshot.calendar
        completion(DayEntry(date: now, item: WidgetSnapshot.read().choose(on: now, calendar: calendar), calendar: calendar))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DayEntry>) -> Void) {
        let snapshot = WidgetSnapshot.read(), calendar = WidgetSnapshot.calendar
        let now = Date(), start = calendar.startOfDay(for: now)
        // Prepare local day boundaries, including short and long days across DST.
        let entries = (0..<15).compactMap { offset -> DayEntry? in
            guard let next = calendar.date(byAdding: .day, value: offset, to: start) else { return nil }
            let date = offset == 0 ? now : next
            return DayEntry(date: date, item: snapshot.choose(on: date, calendar: calendar), calendar: calendar)
        }
        let refresh = calendar.date(byAdding: .day, value: 2, to: start) ?? now.addingTimeInterval(3600)
        completion(Timeline(entries: entries, policy: .after(refresh)))
    }
}

private struct Ribbon: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: 25, y: 20))
        path.addQuadCurve(to: CGPoint(x: 11, y: 39), control: CGPoint(x: 24, y: 30))
        path.addLines([CGPoint(x: 18, y: 38), CGPoint(x: 20, y: 43), CGPoint(x: 28, y: 20)])
        path.addQuadCurve(to: CGPoint(x: 48, y: 33), control: CGPoint(x: 34, y: 35))
        path.addLines([CGPoint(x: 44, y: 29), CGPoint(x: 48, y: 26), CGPoint(x: 28, y: 15)])
        path.addCurve(to: CGPoint(x: 3, y: 12), control1: CGPoint(x: 14, y: 1), control2: CGPoint(x: 5, y: 3))
        path.addCurve(to: CGPoint(x: 27, y: 20), control1: CGPoint(x: 0, y: 21), control2: CGPoint(x: 7, y: 28))
        path.addQuadCurve(to: CGPoint(x: 49, y: 16), control: CGPoint(x: 42, y: 28))
        path.addCurve(to: CGPoint(x: 28, y: 15), control1: CGPoint(x: 57, y: 2), control2: CGPoint(x: 41, y: 0))
        path.closeSubpath()
        return path.applying(CGAffineTransform(scaleX: rect.width / 54, y: rect.height / 46))
    }
}

private struct Candy: View {
    let day: Int
    let accent: Color
    let width: CGFloat
    private static let art: CGImage? = {
        guard let file = Bundle.main.url(forResource: "pencil-bonbons", withExtension: "webp") else { return nil }
        return UIImage(contentsOfFile: file.path)?.cgImage
    }()
    private var piece: CGImage? {
        guard let art = Self.art else { return nil }
        let index = (day - 1) % 12, w = art.width / 4, h = art.height / 3
        return art.cropping(to: CGRect(x: index % 4 * w, y: index / 4 * h, width: w, height: h))
    }
    var body: some View {
        ZStack(alignment: .topTrailing) {
            if let piece {
                Image(decorative: piece, scale: 2).resizable().scaledToFit()
            } else {
                Image(systemName: "gift.fill").resizable().scaledToFit().foregroundStyle(accent)
            }
            Ribbon().fill(accent.opacity(0.50)).overlay(Ribbon().stroke(accent, lineWidth: 0.75))
                .frame(width: width * 0.58, height: width * 0.46).offset(y: -width * 0.2)
        }
        .frame(width: width, height: width)
        .rotationEffect(.degrees(9)).shadow(color: .brown.opacity(0.16), radius: 1, y: 2)
        .accessibilityHidden(true)
    }
}

private struct MonthGrid: View {
    let entry: DayEntry
    let side: CGFloat
    var body: some View {
        let calendar = entry.calendar, target = entry.target
        let first = calendar.date(from: calendar.dateComponents([.year, .month], from: target)) ?? target
        let offset = calendar.component(.weekday, from: first) - 1
        let count = calendar.range(of: .day, in: .month, for: target)?.count ?? 31
        let today = calendar.isDate(entry.date, equalTo: target, toGranularity: .month)
            ? calendar.component(.day, from: entry.date) : 0
        let selected = calendar.component(.day, from: target)
        let dot = side * 0.1
        return VStack(alignment: .leading, spacing: 0) {
            Text("\(calendar.component(.month, from: target)) 月")
                .font(.system(size: side * 0.076, weight: .semibold)).foregroundStyle(entry.accent)
                .padding(.leading, 2)
            HStack(spacing: 0) {
                ForEach(["日","一","二","三","四","五","六"], id: \.self) { value in
                    Text(value).font(.system(size: side * 0.055)).opacity(0.75).frame(maxWidth: .infinity)
                }
            }.frame(height: dot)
            ForEach(0..<6, id: \.self) { row in
                HStack(spacing: 0) {
                    ForEach(0..<7, id: \.self) { col in
                        let day = row * 7 + col + 1 - offset
                        Text(day > 0 && day <= count ? String(day) : " ")
                            .font(.system(size: side * 0.063, weight: day == selected || day == today ? .bold : .regular))
                            .foregroundStyle(day == selected ? .white : (day == today ? entry.accent : Color.primary))
                            .frame(width: dot, height: dot)
                            .background(Circle().fill(day == selected ? entry.accent : .clear))
                            .overlay(alignment: .bottom) {
                                if day == today && today > 0 && day != selected {
                                    Circle().fill(entry.accent).frame(width: 2.5, height: 2.5)
                                }
                            }.frame(maxWidth: .infinity)
                    }
                }.frame(maxHeight: .infinity)
            }
        }.accessibilityHidden(true)
    }
}

struct WidgetFace: View {
    @Environment(\.widgetFamily) private var family
    let entry: DayEntry

    private func details(_ side: CGFloat) -> some View {
        let compact = entry.days >= 100
        return VStack(alignment: .leading, spacing: 0) {
            Text(entry.title).font(.system(size: side * 0.096, weight: .semibold, design: .serif))
                .lineLimit(1).minimumScaleFactor(0.80).privacySensitive()
            HStack(spacing: 0) {
                if entry.days > 0 {
                    VStack(alignment: .leading, spacing: 0) {
                        Text("还有").font(.system(size: side * 0.066))
                        HStack(alignment: .firstTextBaseline, spacing: 3) {
                            Text(String(entry.days)).font(.system(size: side * (compact ? 0.20 : 0.31), design: .serif))
                                .italic().minimumScaleFactor(0.48).contentTransition(.numericText())
                            Text("天").font(.system(size: side * 0.073))
                        }
                    }
                } else {
                    Text(entry.status).font(.system(size: side * 0.11, weight: .semibold, design: .serif))
                        .minimumScaleFactor(0.78)
                }
                Spacer(minLength: 2)
                Candy(day: entry.calendar.component(.day, from: entry.target), accent: entry.accent,
                      width: side * (compact ? 0.24 : 0.34))
            }.lineLimit(1).foregroundStyle(entry.accent).frame(maxHeight: .infinity)
            Text(entry.dateText).font(.system(size: side * 0.072, design: .serif))
                .opacity(0.8).lineLimit(1).minimumScaleFactor(0.70)
        }.padding(.vertical, side * 0.024)
    }

    var body: some View {
        GeometryReader { geometry in
            let side = geometry.size.height
            HStack(spacing: side * 0.058) {
                details(side).frame(width: family == .systemMedium ? side * 0.82 : nil)
                if family == .systemMedium {
                    Rectangle().fill(entry.accent.opacity(0.22)).frame(width: 0.7)
                    MonthGrid(entry: entry, side: side)
                }
            }
            .padding(side * 0.09)
            .frame(width: geometry.size.width, height: side)
            .overlay(RoundedRectangle(cornerRadius: side * 0.112, style: .continuous)
                .inset(by: side * 0.033).stroke(entry.accent.opacity(0.23), style: StrokeStyle(lineWidth: 0.8, dash: [3, 3])))
        }
        .environment(\.colorScheme, .light)
        .foregroundStyle(Color(red: 0.35, green: 0.24, blue: 0.23))
        .containerBackground(for: .widget) {
            LinearGradient(colors: [Color(red: 1, green: 0.99, blue: 0.96), entry.accent.opacity(0.12)],
                           startPoint: .topTrailing, endPoint: .bottomLeading).background(.white)
        }
        .widgetURL(entry.url)
        .accessibilityElement(children: .combine)
    }
}

struct DaysWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: WidgetSnapshot.kind, provider: Provider()) { entry in
            WidgetFace(entry: entry)
        }
        .configurationDisplayName("巧克力倒计时")
        .description("看看还有几天，到那天拆开留给自己的巧克力。")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

private extension ChocolateActivity.ContentState {
    var tint: Color {
        switch paper {
        case "sky": return Color(red: 0.68, green: 0.82, blue: 1)
        case "clover": return Color(red: 0.76, green: 0.9, blue: 0.60)
        default: return Color(red: 1, green: 0.69, blue: 0.79)
        }
    }
}

private struct SugarTwist: Shape {
    func path(in rect: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: 12, y: 12))
        p.addLine(to: CGPoint(x: 3, y: 6))
        p.addQuadCurve(to: CGPoint(x: 2, y: 10), control: CGPoint(x: 0, y: 5))
        p.addLines([CGPoint(x: 1, y: 14), CGPoint(x: 2, y: 18), CGPoint(x: 1, y: 23),
                    CGPoint(x: 12, y: 17)])
        p.closeSubpath()
        return p.applying(CGAffineTransform(scaleX: rect.width / 40, y: rect.height / 28))
    }
}

private struct IslandCandy: View {
    let color: Color
    let width: CGFloat
    var body: some View {
        ZStack {
            SugarTwist().fill(color)
            SugarTwist().fill(color).scaleEffect(x: -1, y: 1)
            Capsule().fill(Color(red: 1, green: 0.82, blue: 0.54))
                .frame(width: width * 0.62, height: width * 0.18)
            Circle().fill(LinearGradient(colors: [color, color.opacity(0.82)], startPoint: .top, endPoint: .bottom))
                .frame(width: width * 0.52, height: width * 0.52)
            Image(systemName: "heart.fill").font(.system(size: width * 0.22)).foregroundStyle(.white)
            Capsule().fill(.white.opacity(0.9)).frame(width: width * 0.1, height: width * 0.04)
                .rotationEffect(.degrees(-35)).offset(x: -width * 0.12, y: -width * 0.14)
        }
        .frame(width: width, height: width * 0.70)
        .rotationEffect(.degrees(-13))
        .accessibilityHidden(true)
    }
}

private struct IslandCount: View {
    let context: ActivityViewContext<ChocolateActivity>
    var body: some View {
        Text(context.isStale ? context.state.afterMidnight : context.state.label)
            .font(.system(.subheadline, design: .rounded, weight: .semibold))
            .foregroundStyle(context.state.tint).monospacedDigit()
            .lineLimit(1).minimumScaleFactor(0.6)
    }
}

private struct IslandTitle: View {
    let state: ChocolateActivity.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(state.title).font(.headline).foregroundStyle(.white).lineLimit(1).privacySensitive()
            Text(state.dateLabel).font(.caption).foregroundStyle(.white.opacity(0.75))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct LiveCountdown: Widget {
    private func target(_ id: String) -> URL? { URL(string: "boxofdays://wish/" + id) }
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: ChocolateActivity.self) { context in
            HStack(spacing: 14) {
                IslandCandy(color: context.state.tint, width: 38)
                IslandTitle(state: context.state)
                IslandCount(context: context)
            }
            .padding(18)
            .activityBackgroundTint(.black)
            .activitySystemActionForegroundColor(.white)
            .widgetURL(target(context.attributes.id))
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    IslandCandy(color: context.state.tint, width: 36).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    IslandCount(context: context).padding(.trailing, 5)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        IslandTitle(state: context.state)
                        Image(systemName: "arrow.up.right.circle.fill")
                            .font(.title).foregroundStyle(context.state.tint).accessibilityHidden(true)
                    }.padding(.horizontal, 8).padding(.bottom, 4)
                }
            } compactLeading: {
                IslandCandy(color: context.state.tint, width: 25)
            } compactTrailing: {
                IslandCount(context: context)
            } minimal: {
                IslandCandy(color: context.state.tint, width: 21)
            }
            .widgetURL(target(context.attributes.id))
            .keylineTint(context.state.tint)
        }
    }
}

@main
struct DaysWidgets: WidgetBundle {
    var body: some Widget {
        DaysWidget()
        LiveCountdown()
    }
}
