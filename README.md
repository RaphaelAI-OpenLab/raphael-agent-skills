<div align="center">

<a href="https://raphael.app">
  <img src="./.claude-plugin/icon.png" alt="Raphael AI Logo" width="72" height="72" />
</a>

<h1>Raphael AI — Official Agent Skills &amp; Visual Asset Auditors</h1>

<p>
  <strong>Offline web visual asset auditors (OpenGraph cards, favicon matrices, LCP image budgets) &amp; deterministic visual/video prompt engineering skills for coding agents.</strong><br/>
  Official MIT-licensed Claude Code Plugin &amp; Agent Skills suite maintained by <a href="https://raphael.app"><strong>Raphael AI (raphael.app)</strong></a>.
</p>

<p>
  <a href="https://raphael.app"><img src="https://img.shields.io/badge/Website-raphael.app-141112?style=for-the-badge" alt="Website" /></a>
  <a href="https://raphael.app/llms.txt"><img src="https://img.shields.io/badge/llms.txt-AI_Ready-A8423F?style=for-the-badge" alt="llms.txt" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-141112?style=for-the-badge" alt="MIT License" /></a>
</p>

</div>

---

## Included Skills &amp; Offline Auditors

1. **`og-social-card-audit`** — Zero-dependency Node.js static scanner (`audit-visual-assets.mjs`) that inspects PNG/JPEG binary headers and route metadata offline to catch relative `og:image` URLs, non-`1200x630` social cards, incomplete `favicon` / `apple-touch-icon` / `512x512` icon matrices, and `>500 KB` hero images risking LCP regressions.
2. **`product-visual-prompting`** — Deterministic, HEX-locked prompt architecture for SaaS hero illustrations, `1200x630` OpenGraph cards, `2.35:1` editorial banners, and GitHub `README` headers with `1:1` center-crop safe zones.
3. **`video-storyboard-prompting`** — Multi-shot storyboard decomposition, camera-trajectory rules, and synced audio/foley cues for 10–30s product launch trailers (Veo, Kling, MAGI-2).

## Quick Install

```bash
# 1. Universal Agent Skills CLI (Claude Code, Codex, Cursor, Gemini CLI, OpenCode)
npx skills add RaphaelAI-OpenLab/raphael-agent-skills

# 2. Claude Code Plugin Marketplace
/plugin marketplace add RaphaelAI-OpenLab/raphael-agent-skills
/plugin install raphael-visual-skills@raphael

# 3. Run the standalone zero-dependency visual asset auditor directly
node skills/og-social-card-audit/scripts/audit-visual-assets.mjs .
```

## Privacy &amp; Security

- **100% Local &amp; Read-Only**: The bundled `audit-visual-assets.mjs` script runs locally using only Node.js built-ins (`node:fs`, `node:path`) with zero npm dependencies and zero outbound network calls.
- Privacy Policy: [https://raphael.app/privacy](https://raphael.app/privacy)
- Official Free Unlimited AI Image &amp; Video Generator: [https://raphael.app](https://raphael.app)

## License

[MIT](./LICENSE) © RAPHAEL AI PTE. LTD.
