#!/usr/bin/env swift
import AppKit
import CoreGraphics
import Foundation

let outDir = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "icons", isDirectory: true)
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

func renderClearLinkIcon(size: Int) -> Data {
    let s = CGFloat(size)
    let cs = CGColorSpaceCreateDeviceRGB()
    guard let ctx = CGContext(
        data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
        space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { fatalError("CGContext failed") }

    let rect = CGRect(x: s * 0.06, y: s * 0.06, width: s * 0.88, height: s * 0.88)
    let r = rect.width * 0.24
    let bg = CGPath(roundedRect: rect, cornerWidth: r, cornerHeight: r, transform: nil)

    ctx.saveGState()
    ctx.addPath(bg)
    ctx.clip()

    let colors = [
        CGColor(red: 0.078, green: 0.125, blue: 0.145, alpha: 1),
        CGColor(red: 0.032, green: 0.048, blue: 0.066, alpha: 1)
    ] as CFArray
    if let g = CGGradient(colorsSpace: cs, colors: colors, locations: [0, 1]) {
        ctx.drawLinearGradient(g, start: CGPoint(x: s * 0.5, y: rect.maxY), end: CGPoint(x: s * 0.5, y: rect.minY), options: [])
    }

    // Two crisp interlocking link capsules (emerald + cyan)
    let lw = max(1.6, rect.width * 0.095)
    ctx.saveGState()
    ctx.translateBy(x: rect.midX, y: rect.midY)
    ctx.rotate(by: CGFloat.pi / 4)

    let linkW = rect.width * 0.40
    let linkH = rect.height * 0.22
    let leftLink = CGRect(x: -linkW * 0.85, y: -linkH / 2, width: linkW, height: linkH)
    let rightLink = CGRect(x: -linkW * 0.15, y: -linkH / 2, width: linkW, height: linkH)

    ctx.setLineWidth(lw)
    ctx.setStrokeColor(CGColor(red: 0.063, green: 0.725, blue: 0.506, alpha: 1))
    ctx.addPath(CGPath(roundedRect: leftLink, cornerWidth: linkH / 2, cornerHeight: linkH / 2, transform: nil))
    ctx.strokePath()

    ctx.setStrokeColor(CGColor(red: 0, green: 0.898, blue: 1, alpha: 1))
    ctx.addPath(CGPath(roundedRect: rightLink, cornerWidth: linkH / 2, cornerHeight: linkH / 2, transform: nil))
    ctx.strokePath()
    ctx.restoreGState()

    ctx.addPath(bg)
    ctx.setLineWidth(max(1, s * 0.02))
    ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.14))
    ctx.strokePath()
    ctx.restoreGState()

    let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
    return rep.representation(using: .png, properties: [:])!
}

for size in [16, 48, 128] {
    try renderClearLinkIcon(size: size).write(to: outDir.appendingPathComponent("icon-\(size).png"))
}
