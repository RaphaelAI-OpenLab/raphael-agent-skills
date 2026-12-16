#!/usr/bin/env node
"use strict";
/**
 * Zero-dependency offline static auditor for web visual assets:
 * 1. Scans public/static directories for OG social cards, favicons, and oversized hero images (>500KB).
 * 2. Reads PNG and JPEG binary headers directly to verify exact pixel dimensions without external packages.
 * 3. Audits HTML/JSX/TSX/Astro/Vue metadata files for missing og:image, twitter:card, or relative OG URLs.
 */

const fs = require("node:fs");
const path = require("node:path");

const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  ".astro",
  ".turbo",
  "coverage",
]);

function readImageDimensions(filePath) {
  try {
    const fd = fs.openSync(filePath, "r");
    const buf = Buffer.alloc(64);
    const bytesRead = fs.readSync(fd, buf, 0, 64, 0);
    fs.closeSync(fd);
    if (bytesRead < 24) return null;

    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      return {
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20),
        format: "png",
      };
    }

    // JPEG signature: FF D8
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      const full = fs.readFileSync(filePath);
      let offset = 2;
      while (offset + 9 < full.length) {
        if (full[offset] !== 0xff) break;
        const marker = full[offset + 1];
        const len = full.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
          return {
            height: full.readUInt16BE(offset + 5),
            width: full.readUInt16BE(offset + 7),
            format: "jpeg",
          };
        }
        offset += 2 + len;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function walkFiles(dir, maxFiles = 1500, out = []) {
  if (out.length >= maxFiles || !fs.existsSync(dir)) return out;
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const ent of entries) {
    if (out.length >= maxFiles) break;
    if (IGNORE_DIRS.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkFiles(full, maxFiles, out);
    } else if (ent.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function auditRepository(targetDir) {
  const root = path.resolve(targetDir);
  const files = walkFiles(root);
  const findings = [];
  const summary = {
    scannedFiles: files.length,
    ogImageDeclared: false,
    twitterCardDeclared: false,
    hasFavicon: false,
    hasAppleTouchIcon: false,
    has512Icon: false,
    oversizedImages: [],
  };

  for (const f of files) {
    const rel = path.relative(root, f);
    const base = path.basename(f).toLowerCase();
    const ext = path.extname(f).toLowerCase();

    if ([".png", ".jpg", ".jpeg", ".webp", ".ico", ".svg"].includes(ext)) {
      const stat = fs.statSync(f);
      if (base.includes("favicon")) summary.hasFavicon = true;
      if (base.includes("apple-touch-icon")) summary.hasAppleTouchIcon = true;

      if (stat.size > 500 * 1024 && !rel.includes("raw_")) {
        summary.oversizedImages.push({
          file: rel,
          sizeKB: Math.round(stat.size / 1024),
        });
      }

      if ([".png", ".jpg", ".jpeg"].includes(ext)) {
        const dims = readImageDimensions(f);
        if (dims) {
          if (dims.width === 512 && dims.height === 512) {
            summary.has512Icon = true;
          }
          if (
            (base.includes("og-image") || base.includes("opengraph")) &&
            (dims.width !== 1200 || dims.height !== 630)
          ) {
            findings.push({
              severity: "warn",
              code: "OG_DIMENSIONS_NON_STANDARD",
              file: rel,
              message: `Social preview image is ${dims.width}x${dims.height}px (recommended: 1200x630px, 1.91:1).`,
            });
          }
        }
      }
    }

    if (
      [".html", ".tsx", ".jsx", ".astro", ".vue", ".svelte", ".ts", ".js"].includes(
        ext
      )
    ) {
      let content = "";
      try {
        content = fs.readFileSync(f, "utf8");
      } catch {
        continue;
      }
      if (content.includes("og:image") || content.includes("openGraph")) {
        summary.ogImageDeclared = true;
        const relOgMatch = content.match(
          /property=["']og:image["']\s+content=["'](\/[^"']+)["']/i
        );
        if (relOgMatch) {
          findings.push({
            severity: "error",
            code: "RELATIVE_OG_IMAGE_URL",
            file: rel,
            message: `og:image uses a relative path (${relOgMatch[1]}). Social crawlers require an absolute HTTPS URL.`,
          });
        }
      }
      if (
        content.includes("twitter:card") ||
        content.includes("summary_large_image")
      ) {
        summary.twitterCardDeclared = true;
      }
    }
  }

  if (!summary.ogImageDeclared) {
    findings.push({
      severity: "warn",
      code: "MISSING_OG_IMAGE",
      file: ".",
      message: "No og:image or Next.js openGraph metadata declaration detected.",
    });
  }
  if (!summary.twitterCardDeclared) {
    findings.push({
      severity: "info",
      code: "MISSING_TWITTER_CARD",
      file: ".",
      message: "No twitter:card (summary_large_image) declaration detected.",
    });
  }
  if (
    !summary.hasFavicon ||
    !summary.hasAppleTouchIcon ||
    !summary.has512Icon
  ) {
    findings.push({
      severity: "info",
      code: "INCOMPLETE_ICON_MATRIX",
      file: "public/",
      message: `Icon coverage: favicon=${summary.hasFavicon}, apple-touch-icon=${summary.hasAppleTouchIcon}, 512x512-png=${summary.has512Icon}.`,
    });
  }
  for (const item of summary.oversizedImages.slice(0, 8)) {
    findings.push({
      severity: "warn",
      code: "OVERSIZED_IMAGE_LCP_RISK",
      file: item.file,
      message: `Image weighs ${item.sizeKB} KB (>500 KB), risking LCP regressions.`,
    });
  }

  return { root, summary, findings };
}

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--")) || ".";
const asJson = args.includes("--json");
const report = auditRepository(target);

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Visual Asset Audit for: ${report.root}`);
  console.log(`Scanned files: ${report.summary.scannedFiles}`);
  if (report.findings.length === 0) {
    console.log(
      "✔ All social cards, icon matrices, and image budgets look clean."
    );
  } else {
    for (const f of report.findings) {
      console.log(
        `[${f.severity.toUpperCase()}] ${f.code} (${f.file}): ${f.message}`
      );
    }
  }
}
