import Foundation

/// Shared with the extension. There is deliberately no field for a message,
/// journal entry, account, session or password in the serialized format.
struct Countdown: Codable, Equatable {
    let id: String
    let date: String
    let title: String
    let paper: String
    var isLetter: Bool { !paper.isEmpty }

    func day(in calendar: Calendar) -> Date? {
        let fields = date.split(separator: "-").compactMap { Int($0) }
        guard fields.count == 3,
              let value = calendar.date(from: DateComponents(year: fields[0], month: fields[1], day: fields[2])),
              calendar.component(.month, from: value) == fields[1],
              calendar.component(.day, from: value) == fields[2] else { return nil }
        return calendar.startOfDay(for: value)
    }

    static func validID(_ id: String) -> Bool {
        (8...80).contains(id.utf8.count) && id.utf8.allSatisfy {
            (48...57).contains($0) || (65...90).contains($0) || (97...122).contains($0) || $0 == 45 || $0 == 95
        }
    }

    var valid: Bool {
        Self.validID(id) && date.count == 10 && day(in: Calendar(identifier: .gregorian)) != nil
            && !title.isEmpty && title.utf16.count <= 45
            && ["", "rose", "sky", "clover"].contains(paper)
    }
}

struct WidgetSnapshot: Codable, Equatable {
    let items: [Countdown]
    let preferred: String
    static let empty = WidgetSnapshot(items: [], preferred: "")
    static let kind = "BoxCountdown"

    static var calendar: Calendar {
        var value = Calendar(identifier: .gregorian)
        value.timeZone = .autoupdatingCurrent
        return value
    }

    func choose(on date: Date, calendar: Calendar) -> Countdown? {
        let today = calendar.startOfDay(for: date)
        // Input is ordered by date and id. Missed letters wait for the reader.
        var ready: Countdown?
        var first: Countdown?
        for item in items {
            guard let day = item.day(in: calendar), item.isLetter || day >= today else { continue }
            if item.id == preferred { return item }
            if ready == nil && item.isLetter && day <= today { ready = item }
            if first == nil { first = item }
        }
        return ready ?? first
    }

    private static var location: URL? {
        guard let group = Bundle.main.object(forInfoDictionaryKey: "BoxGroup") as? String else { return nil }
        return FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?
            .appendingPathComponent("countdown-v1.json")
    }

    static func read() -> Self {
        guard let file = location, let data = try? Data(contentsOf: file),
              let decoded = try? JSONDecoder().decode(Self.self, from: data) else { return .empty }
        return decoded
    }

    static func replace(with body: String) throws -> Bool {
        guard let file = location else { throw CocoaError(.fileWriteNoPermission) }
        let input = try JSONDecoder().decode(Self.self, from: Data(body.utf8))
        guard input.items.count <= 1000, input.items.allSatisfy(\.valid),
              input.preferred.isEmpty || input.items.contains(where: { $0.id == input.preferred })
        else { throw CocoaError(.fileReadCorruptFile) }
        guard input != read() else { return false }
        // Re-encode the allowlisted model, never the original JavaScript payload.
        try JSONEncoder().encode(input).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        return true
    }
}
