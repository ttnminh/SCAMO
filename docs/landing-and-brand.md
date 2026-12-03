# Landing page and brand identity

## What was done

The Next.js application now serves a Vietnamese landing page at `/`. The page describes online fraud in Vietnam, the anti-fraud measures that MoMo reports, and the place of ScaMo before the MoMo transaction. It links to the GitHub repository, the Chrome extension ZIP and the web editor. The conversation editor moved from `/` to `/thu-ngay` and uses the same design. The brand uses neobrutalism with the MoMo magenta family. GSAP animates the page.

## Files created / modified

| File | Action | Purpose |
|------|--------|---------|
| `app/page.js` | Modified | Server entry: reads the extension version and checks the download file at build time |
| `app/Landing.js` | Created | Landing content, sources and GSAP animation |
| `app/landing.module.css` | Created | Scoped neobrutalist styles and design tokens |
| `app/layout.js` | Modified | Loads Be Vietnam Pro and JetBrains Mono with the Vietnamese subset; no global stylesheet |
| `app/SiteChrome.js` | Created | Navigation and footer shared by both pages |
| `app/thu-ngay/page.js` | Moved, modified | Conversation editor at `/thu-ngay`, with usage steps, service status and GSAP intro |
| `app/thu-ngay/editor.module.css` | Created | Neobrutalist styles for the DOM that `client/editor.mjs` and `client/panel.mjs` build |
| `app/thu-ngay/layout.js` | Created | Page title for the editor |
| `app/icon.svg` | Created | Favicon (brand mark) |
| `public/brand/scamo-mark.svg` | Created | Brand mark |
| `public/brand/scamo-logo.svg` | Created | Mark with wordmark |
| `scripts/package-extension.mjs` | Modified | Copies the ZIP to `public/downloads/scamo-extension.zip` |
| `.gitignore` | Modified | Ignores `public/downloads/` |
| `package.json` | Modified | Adds `gsap` and `@gsap/react` |

## Brand tokens

| Token | Value | Use |
|------|-------|-----|
| Magenta | `#A50064` | Primary actions, mark, warnings from ScaMo |
| Hot pink | `#D82D8B` | Focus ring |
| Pink | `#FFD6EC` | Tags, chat header |
| Cream | `#FFF4F9` | Page background with dot grid |
| Yellow | `#FFE45C` | Highlights, flagged messages, download card |
| Mint | `#B8F2D0` | Safe or neutral states |
| Ink | `#111111` | 3 px borders and hard offset shadows |
| Plum | `#2B0A20` | Dark section background |

Headings and body text use Be Vietnam Pro (weights 400–900). Labels use JetBrains Mono. The mark is a white chat bubble with an exclamation point on a magenta tile with a hard shadow. The wordmark sets "Sca" in ink and "Mo" in magenta. Do not use the MoMo logo or wordmark.

## Editor page

The editor page keeps `client/editor.mjs` and `client/panel.mjs` unchanged. `editor.module.css` styles their elements through scoped `:global` selectors. Outgoing messages align right with a mint background. A preview or neutral result uses a yellow panel; a `possible_risk` result, which contains evidence headings, uses a magenta panel. `app/style.css` is no longer loaded by the web app. The extension ZIP still copies it for `sample.html`, so do not remove it.

## Release steps

1. Run `SCAMO_ASSESS_URL=https://your-host/assess npm run extension`.
2. Run `npm run build`.

The page checks for the ZIP at build time. If the file is missing, the page shows build instructions instead of a broken download link.

## Animation

All animation runs inside `gsap.matchMedia()` with `prefers-reduced-motion: no-preference`. The page uses `gsap.from`, so content stays visible when JavaScript fails or motion is reduced. SplitText splits the title into words, not characters, so Vietnamese diacritics stay with their letters.

## Sources

Every figure on the page has a source link. The page uses the Bộ Công an 2025 figure of more than 8,000 billion VND and does not show the 11-month figure of 6,000 billion VND. MoMo efficiency figures (29,000 abnormal transactions per day, 99.5% of warned users stopping) are labelled as MoMo's own claims. The multi-sector warning network is labelled as a proposal.

## Why it matters

The contest needs a public product URL. The landing page explains the problem and the product before a visitor opens the editor or installs the extension. It presents ScaMo as an independent prototype that warns at the chat stage, before MoMo's transaction-time protection, and it states that ScaMo is not an official MoMo product.

Two gaps remain. The GitHub repository is private, so the GitHub links return 404 for visitors until the owner makes it public. The live `/assess` service now runs on Cloudflare Workers with DeepSeek after explicit preview consent. See deepseek-deployment.md for the current URL and release checks.
