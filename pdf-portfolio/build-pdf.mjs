import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { buildPortfolioHtml } from './template.mjs'
import { PORTFOLIO_META, PUBLIC_LINKS } from './data.mjs'

const STUDIO_DIR = import.meta.dirname
const ROOT = path.resolve(STUDIO_DIR, '..')
const OUT_DIR = path.join(ROOT, 'reports', 'living-blueprint-phase51')
fs.mkdirSync(OUT_DIR, { recursive: true })

const PDF_NAME = `${PORTFOLIO_META.brandZh}_工程项目集_LivingBlueprint_${PORTFOLIO_META.version}.pdf`
const PDF_PATH = path.join(OUT_DIR, PDF_NAME)
const HTML_PATH = path.join(STUDIO_DIR, 'dist-portfolio.html')

const PAGE_PREVIEW_NAMES = [
  '01-Overview.png',
  '02-Nexus.png',
  '03-NewCrisp.png',
  '04-FlowOps.png',
  '05-Connected-Systems.png',
]

// 1. Build HTML source
const html = buildPortfolioHtml()
fs.writeFileSync(HTML_PATH, html, 'utf8')

// 2. Render vector + selectable-text A4 PDF via headless Chromium
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 1754 } })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts?.ready)
  await page.waitForTimeout(250)

  // Quick DOM overflow audit before generating PDF
  const domAudit = await page.evaluate(() => {
    const pages = Array.from(document.querySelectorAll('.page'))
    return pages.map((el, i) => ({
      page: i + 1,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      overflowY: Math.max(0, el.scrollHeight - el.clientHeight),
      overflowX: Math.max(0, el.scrollWidth - el.clientWidth),
      links: Array.from(el.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')),
    }))
  })

  await page.pdf({
    path: PDF_PATH,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: false,
    margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
  })
  await page.close()

  // 3. Verify & Rasterize ACTUAL GENERATED PDF pages using macOS PDFKit (Swift)
  // Includes real rendered PDF font-size auditing + strict sensitive-info scanning with exact allowlist.
  const swiftInspector = `
import Foundation
import PDFKit
import AppKit

let pdfPath = CommandLine.arguments[1]
let outDir = CommandLine.arguments[2]
let names = Array(CommandLine.arguments[3...])

guard let doc = PDFDocument(url: URL(fileURLWithPath: pdfPath)) else {
  fputs("Failed to open PDF\\n", stderr)
  exit(1)
}

var result: [String: Any] = [
  "pageCount": doc.pageCount,
  "attributes": doc.documentAttributes?.mapKeysToStrings() ?? [:]
]

var pagesInfo: [[String: Any]] = []
var allLinks: [String] = []
var allText = ""
var allFontSizes: [Double] = []

for i in 0..<doc.pageCount {
  guard let p = doc.page(at: i) else { continue }
  let box = p.bounds(for: .mediaBox)
  let text = p.string ?? ""
  allText += text + "\\n"

  // Measure actual rendered font point sizes from PDFPage.attributedString
  var pageSizes: [Double] = []
  if let attr = p.attributedString {
    let fullStr = attr.string as NSString
    attr.enumerateAttribute(.font, in: NSRange(location: 0, length: attr.length), options: []) { val, range, _ in
      guard let font = val as? NSFont else { return }
      let pt = round(Double(font.pointSize) * 10.0) / 10.0
      let sub = fullStr.substring(with: range)
      let nonWsCount = sub.unicodeScalars.filter { !CharacterSet.whitespacesAndNewlines.contains($0) }.count
      if nonWsCount > 0 && pt > 0 {
        for _ in 0..<nonWsCount {
          pageSizes.append(pt)
          allFontSizes.append(pt)
        }
      }
    }
  }
  pageSizes.sort()
  let pCount = pageSizes.count
  let minPt = pCount > 0 ? pageSizes.first! : 0
  let p10Pt = pCount > 0 ? pageSizes[Int(Double(pCount - 1) * 0.10)] : 0
  let medianPt = pCount > 0 ? pageSizes[Int(Double(pCount - 1) * 0.50)] : 0
  let p90Pt = pCount > 0 ? pageSizes[Int(Double(pCount - 1) * 0.90)] : 0
  let ge8Pt = pCount > 0 ? round(Double(pageSizes.filter { $0 >= 8.0 }.count) / Double(pCount) * 1000.0) / 10.0 : 0
  let lt7PtCount = pageSizes.filter { $0 < 7.0 }.count

  var pageLinks: [String] = []
  for ann in p.annotations {
    if let url = ann.url?.absoluteString {
      pageLinks.append(url)
      allLinks.append(url)
    }
  }
  pagesInfo.append([
    "page": i + 1,
    "widthPt": round(box.width * 10) / 10,
    "heightPt": round(box.height * 10) / 10,
    "charCount": text.count,
    "linkCount": pageLinks.count,
    "links": pageLinks,
    "fontAudit": [
      "minPt": minPt,
      "p10Pt": p10Pt,
      "medianPt": medianPt,
      "p90Pt": p90Pt,
      "pctAtLeast8Pt": ge8Pt,
      "charsUnder7Pt": lt7PtCount
    ]
  ])

  // Render high-res preview PNG directly from actual PDF page (~173 DPI)
  if i < names.count {
    let scale: CGFloat = 2.4
    let w = Int(round(box.width * scale))
    let h = Int(round(box.height * scale))
    let rep = NSBitmapImageRep(
      bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h,
      bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
      colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0
    )!
    let ctx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = ctx
    NSColor.white.setFill()
    NSRect(x: 0, y: 0, width: w, height: h).fill()
    ctx.cgContext.scaleBy(x: scale, y: scale)
    p.draw(with: .mediaBox, to: ctx.cgContext)
    NSGraphicsContext.restoreGraphicsState()
    if let png = rep.representation(using: .png, properties: [:]) {
      try png.write(to: URL(fileURLWithPath: outDir + "/" + names[i]))
    }
  }
}

extension Dictionary {
  func mapKeysToStrings() -> [String: String] {
    var out: [String: String] = [:]
    for (k, v) in self { out[String(describing: k)] = String(describing: v) }
    return out
  }
}

allFontSizes.sort()
let totalChars = allFontSizes.count
result["overallFontAudit"] = [
  "minPt": totalChars > 0 ? allFontSizes.first! : 0,
  "p10Pt": totalChars > 0 ? allFontSizes[Int(Double(totalChars - 1) * 0.10)] : 0,
  "medianPt": totalChars > 0 ? allFontSizes[Int(Double(totalChars - 1) * 0.50)] : 0,
  "p90Pt": totalChars > 0 ? allFontSizes[Int(Double(totalChars - 1) * 0.90)] : 0,
  "pctAtLeast8Pt": totalChars > 0 ? round(Double(allFontSizes.filter { $0 >= 8.0 }.count) / Double(totalChars) * 1000.0) / 10.0 : 0,
  "charsUnder7Pt": allFontSizes.filter { $0 < 7.0 }.count
]

result["pages"] = pagesInfo
let uniqueLinks = Array(Set(allLinks)).sorted()
result["uniqueLinks"] = uniqueLinks

// Strict sensitive-info scan (authorized owner phone/email/Feishu URLs are allowlisted separately)
let forbiddenPatterns = [
  "localhost", "127.0.0.1", "/Users/", "file://",
  "eyJhbGci", "whsec_", "Bearer ", "jdbc:mysql",
  "REDIS_PASSWORD", "JWT_SECRET", "Set-Cookie", "id_card", "身份证"
]
let combinedScanTarget = allText + "\\n" + uniqueLinks.joined(separator: "\\n")
result["sensitiveHits"] = forbiddenPatterns.filter { combinedScanTarget.contains($0) }

// Exact allowlist check for owner-authorized public contacts & Feishu links
let authorizedChecks = [
  "18230238115",
  "fushikan19910211@163.com",
  "tel:18230238115",
  "mailto:fushikan19910211@163.com",
  "https://my.feishu.cn/wiki/ZcO0wWSndiK68YkgGfJc4uznnth?from=from_copylink",
  "https://my.feishu.cn/wiki/KtqKw3TtFi77uukNtqMc3svZnlo?from=from_copylink"
]
result["authorizedPublicItemsVerified"] = authorizedChecks.filter { combinedScanTarget.contains($0) }

result["keyTermsVerified"] = [
  "小淼", "简小淼", "河北工程大学", "让软件运行",
  "80,001", "10,001", "46.51%", "3.85%",
  "/v1/web/screenshot-jobs", "OPS-20261209-0002", "OPS-20261127-0002",
  "13.81", "7.59 MB", "Shadow DOM", "Outbox",
  "Java 后端简历", "Java 全栈简历"
].filter { allText.contains($0) }

let jsonData = try JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted, .sortedKeys])
print(String(data: jsonData, encoding: .utf8)!)
`
  const swiftFile = path.join(STUDIO_DIR, '_inspect_pdf.swift')
  fs.writeFileSync(swiftFile, swiftInspector, 'utf8')
  const inspectRaw = execFileSync('swift', [swiftFile, PDF_PATH, OUT_DIR, ...PAGE_PREVIEW_NAMES], {
    encoding: 'utf8',
  })
  fs.unlinkSync(swiftFile)

  const pdfCheck = JSON.parse(inspectRaw)
  const pdfBytes = fs.statSync(PDF_PATH).size

  // 4. Generate 5-Page Overview Contact Sheet (PDF_OVERVIEW.png) from actual rendered PDF PNGs
  const overviewPage = await browser.newPage({ viewport: { width: 1800, height: 1120 }, deviceScaleFactor: 2 })
  const thumbs = PAGE_PREVIEW_NAMES.map((name, i) => {
    const b64 = fs.readFileSync(path.join(OUT_DIR, name)).toString('base64')
    return { name, idx: i + 1, uri: `data:image/png;base64,${b64}` }
  })
  await overviewPage.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;padding:34px 40px;background:#ecebe3;color:#1a2e26;font-family:'PingFang SC',sans-serif}
    header{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:16px;border-bottom:1.5px solid #1a2e26;margin-bottom:24px}
    h1{margin:0;font-family:'Songti SC',serif;font-size:30px}
    .meta{font-family:Menlo,monospace;font-size:13px;color:#52685e}
    .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:18px;align-items:start}
    .card{display:flex;flex-direction:column;gap:8px}
    .card img{width:100%;border-radius:6px;box-shadow:0 12px 30px rgba(18,36,29,0.16);border:1px solid rgba(26,46,38,0.18)}
    .lbl{font-family:Menlo,monospace;font-size:12px;font-weight:700;color:#2c7a5f;text-align:center}
  </style></head><body>
    <header>
      <h1>${PORTFOLIO_META.brandZh} · 工程项目集（Living Blueprint ${PORTFOLIO_META.version} · 五页总览）</h1>
      <span class="meta">A4 Portrait (210 × 297 mm) · 5 Pages · ${(pdfBytes / 1024 / 1024).toFixed(2)} MB · Rendered from Final PDF</span>
    </header>
    <div class="grid">
      ${thumbs.map((t) => `<div class="card"><img src="${t.uri}"/><div class="lbl">P${t.idx} · ${t.name.replace('.png', '')}</div></div>`).join('')}
    </div>
  </body></html>`, { waitUntil: 'load' })
  await overviewPage.screenshot({ path: path.join(OUT_DIR, 'PDF_OVERVIEW.png'), fullPage: true })
  await overviewPage.close()

  // 5. Generate Mobile PDF Reader Scaled Preview (390px phone viewport)
  const mobPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  await mobPage.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;padding:12px;background:#262928;display:flex;flex-direction:column;gap:12px}
    .bar{color:#d7e0dc;font-family:Menlo,monospace;font-size:10px;text-align:center}
    img{width:100%;border-radius:4px;box-shadow:0 6px 18px rgba(0,0,0,0.4)}
  </style></head><body>
    <div class="bar">MOBILE PDF VIEWER PREVIEW (390px WIDTH) · ${PORTFOLIO_META.brandZh} V1.1 · P1 &amp; P5</div>
    <img src="${thumbs[0].uri}"/>
    <img src="${thumbs[4].uri}"/>
  </body></html>`, { waitUntil: 'load' })
  await mobPage.screenshot({ path: path.join(OUT_DIR, 'mobile-pdf-preview.png'), fullPage: true })
  await mobPage.close()

  const summary = {
    pdfFile: PDF_NAME,
    pdfBytes,
    pdfMB: Number((pdfBytes / 1024 / 1024).toFixed(2)),
    authorizedPublicUrls: [
      PUBLIC_LINKS.home.url,
      PUBLIC_LINKS.github.url,
      PUBLIC_LINKS.resumes.backend.url,
      PUBLIC_LINKS.resumes.fullstack.url,
    ],
    domAudit,
    pdfVerification: pdfCheck,
  }
  fs.writeFileSync(path.join(OUT_DIR, 'pdf-verification.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8')
  console.log('PDF BUILD & VERIFICATION SUMMARY:\n' + JSON.stringify(summary, null, 2))
} finally {
  await browser.close()
}
