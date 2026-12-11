import Foundation
import SwiftUI

// Research-only, explicitly requested loopback lookup. Never send the full document.
struct LocalLexicalReply: Decodable {
    struct Match: Decodable { let form: String; let method: String }
    struct Sense: Decodable {
        let term: String
        let source: String
        let version: String
        let digest: String
        let id: String
        let definitions: [String]
        let license: String
        let attribution: String
        let kind: String?
        let match: Match?
    }
    struct Grade: Decodable {
        let term: String
        let pos: String
        let level: String
        let attribution: String
    }
    let senses: [Sense]
    let grades: [Grade]
    let resources: [String]
    let unavailable: [String]
    let advancedStatus: String?
}
private final class NoLexicalRedirect: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}
enum LocalLexicalService {
    static let locales = ["en","zh-Hans","zh-Hant","ja","ko","ru","es","fr","de","ar","he"]
    struct Query: Encodable { let term: String; let locale: String; let expand: Bool; let advanced: Bool }
    static func lookup(_ term: String, locale: String, expand: Bool, advanced: Bool) async throws -> LocalLexicalReply {
        guard !term.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              term.unicodeScalars.count <= 256, locales.contains(locale) else {
            throw NSError(domain: "PARENO.LocalLexical", code: 1, userInfo: [NSLocalizedDescriptionKey: "Enter a word or short phrase."])
        }
        var req = URLRequest(url: URL(string: "http://127.0.0.1:8765/api/lexical")!)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("http://127.0.0.1:8765", forHTTPHeaderField: "Origin")
        req.httpBody = try JSONEncoder().encode(Query(term: term, locale: locale, expand: expand, advanced: advanced && ["ko","ar"].contains(locale)))
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 30
        config.timeoutIntervalForResource = 45
        config.httpShouldSetCookies = false
        config.connectionProxyDictionary = [:]
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        let session = URLSession(configuration: config, delegate: NoLexicalRedirect(), delegateQueue: nil)
        defer { session.invalidateAndCancel() }
        let (data, response) = try await session.data(for: req)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200, data.count <= 2_000_000 else {
            throw NSError(domain: "PARENO.LocalLexical", code: 2, userInfo: [NSLocalizedDescriptionKey: "Local dictionary unavailable or rejected."])
        }
        return try JSONDecoder().decode(LocalLexicalReply.self, from: data)
    }
}
struct LocalLexicalView: View {
    @State private var term: String
    @State private var locale = "en"
    @State private var expand = false
    @State private var advanced = false
    @State private var busy = false
    @State private var status = ""
    @State private var reply: LocalLexicalReply?
    @State private var generation = UUID()
    init(selection: String) { _term = State(initialValue: selection.unicodeScalars.count <= 256 ? selection : "") }
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Local dictionary · Research").font(.headline)
            Text("Only this word or phrase is sent to the explicitly running localhost service. No document upload or learning profile changes.").font(.caption).foregroundStyle(.secondary)
            TextField("Word or phrase", text: $term)
            Picker("Source language", selection: $locale) {
                ForEach(LocalLexicalService.locales, id: \.self) { Text($0).tag($0) }
            }
            Toggle("Expand word forms", isOn: $expand)
            if ["ko","ar"].contains(locale) { Toggle("Optional local language model", isOn: $advanced) }
            HStack {
                Button("Look up locally") { search() }.disabled(busy || term.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                if busy { ProgressView().controlSize(.small) }
            }
            Text(status).font(.caption).foregroundStyle(.secondary)
            ScrollView {
                if let reply {
                    VStack(alignment: .leading, spacing: 8) {
                        ForEach(Array(reply.senses.enumerated()), id: \.offset) { _, sense in
                            VStack(alignment: .leading, spacing: 3) {
                                Text(sense.term).font(.headline)
                                Text(sense.kind == "translation" ? "Translation equivalents, not definitions" : "Dictionary candidate").font(.caption)
                                Text(sense.definitions.joined(separator: " / ")).textSelection(.enabled)
                                if let match = sense.match, match.method == "expanded" { Text("Expanded form: " + match.form).font(.caption) }
                                Text([sense.source,sense.license,sense.attribution].joined(separator: " · ")).font(.caption2).foregroundStyle(.secondary)
                            }
                            Divider()
                        }
                        if !reply.grades.isEmpty {
                            Text("CEFR-J headword/POS grades, not learner proficiency").font(.caption).bold()
                            ForEach(Array(reply.grades.enumerated()), id: \.offset) { _, grade in
                                Text("\(grade.term) · \(grade.pos) · \(grade.level) · \(grade.attribution)").font(.caption)
                            }
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .padding(16).frame(width: 380, height: 480)
        .onDisappear { generation = UUID() }
    }
    private func search() {
        let token = UUID(); generation = token; busy = true; reply = nil; status = ""
        let q = term, l = locale, e = expand, a = advanced
        Task { @MainActor in
            do {
                let result = try await LocalLexicalService.lookup(q, locale: l, expand: e, advanced: a)
                guard generation == token else { return }
                reply = result
                status = "Sources: " + result.resources.joined(separator: ", ") + ". Unavailable: " + result.unavailable.joined(separator: ", ") + ". " + (result.advancedStatus ?? "")
            } catch {
                guard generation == token else { return }
                status = error.localizedDescription
            }
            busy = false
        }
    }
}
