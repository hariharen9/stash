<p align="center">
  <img src="assets/logo-nobg.png" alt="Stash logo" width="128" />
</p>

<p align="center">
  <strong>Save it, find it.</strong> A modern, fast, neobrutalist, open-source save-for-later app for links, notes, todos, and images.<br/>
  Built to replace the <em>"WhatsApp self-chat as a clipboard"</em> habit - each user brings their own free <a href="https://convex.dev">Convex</a> backend.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-161616?style=for-the-badge&logo=react&logoColor=74c0fc" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-161616?style=for-the-badge&logo=typescript&logoColor=74c0fc" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Convex-Backend-161616?style=for-the-badge&color=ffd93d&labelColor=161616" alt="Convex" />
  <img src="https://img.shields.io/badge/PWA-Offline%20Ready-161616?style=for-the-badge&color=8ce99a&labelColor=161616" alt="PWA Offline Ready" />
  <img src="https://img.shields.io/badge/License-MIT-161616?style=for-the-badge&color=ff7eb6&labelColor=161616" alt="MIT License" />
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-smart-link-intelligence">Link Intelligence</a> •
  <a href="#-quick-start-under-5-minutes">Quick Start</a> •
  <a href="#-deploy-to-production">Deploy</a> •
  <a href="#%EF%B8%8F-keyboard--touch-shortcuts">Shortcuts</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-troubleshooting">Troubleshooting</a>
</p>

---

## ✨ Why Stash?

Most people dump links, half-baked ideas, and screenshots into a self-DM on WhatsApp or Slack—and never find them again. **Stash** gives you a single, tactile, self-hosted inbox that captures in under a second, enriches links automatically on the server, works offline, and lets you find anything instantaneously.

- **Owner-first & optional multi-user:** The first account created becomes the owner; by default up to `MAX_USERS=30` accounts can sign up (with image uploads restricted to the owner so free Convex storage stays safe), or set `ALLOW_SIGNUP=false` for strict single-user mode.
- **Zero-API-key link enrichment:** Server-side Convex actions fetch Open Graph, Twitter, oEmbed, and public API metadata with a 5-second timeout.
- **Never loses a save:** Optimistic UI + IndexedDB (`idb`) offline queue + automatic sync on reconnect.

---

## 🟠 Why Convex?

Stash lets every user bring their own backend in under 5 minutes without provisioning servers, managing Postgres migrations, or wiring separate S3 buckets and Redis queues:

- **All-in-one backend:** Database, full-text search indexes (`search_items`), file storage (for WebP images), scheduled crons (30-day Trash purge), and auth all live in one TypeScript codebase.
- **Realtime sync out of the box:** Save a link on your phone or in one tab and watch it appear—and enrich with its title and thumbnail—instantly everywhere else.
- **CORS-free server actions:** Link metadata fetching (`convex/metadata.ts`) runs server-side in Convex actions, avoiding browser CORS restrictions with zero extra proxy servers.
- **Generous free tier:** Each user runs their own isolated Convex deployment for free.

> I have no affiliation to Convex, just came across it and felt it fits perfectly for this tool's idea. Its easy to setup, anyone can do so no data privacy risks. BYOB ( Bring your own backend 😜)

---

## ⚡ Features

### Capture & Input

- **Paste anywhere:** Press `Ctrl/Cmd + V` anywhere on the page to immediately save links, notes, or clipboard images.
- **Drag & drop:** Drop text or image files anywhere onto the window.
- **Inline `#tags`:** Type `#dev #reading` anywhere in a capture (e.g. `https://react.dev/learn#hooks #dev #react`)—Stash extracts standalone tags without breaking URL `#fragments`.
- **Expandable todo & note composer:** Single-line `Enter` saves instantly; `Shift + Enter` expands into a multi-line composer with `+ ☐ Todo` (`- [ ] `) and quick `+#tag` chips.
- **Multi-link paste splitting:** Pasting multiple URLs at once—even inside a WhatsApp or chat message with prose—offers a 1-click prompt to split them into separate enriched link cards (or keep them as a single note).
- **Sticky Project Tag (`📌 + Project tag`):** Pin an active project tag (e.g. `#house-hunt`) in the capture bar so every pasted link, note, or Android share-sheet item is tagged automatically.
- **Auto-tagging, domain & keyword rules:** Automatically tags saved links by type (`youtube` → `#video`, `github` → `#repo`, `.pdf` → `#pdf`, `99acres`/`magicbricks`/`housing`/`nobroker` → `#housing`, etc.) plus custom domain (`arxiv.org` → `#research`) and keyword (`3bhk` → `#3bhk`) rules configured in Settings.
- **Duplicate link protection:** Saving an existing URL bumps it back to the top and offers an `Open` toast action instead of creating duplicates.
- **Android Share Target:** Installed PWAs receive links, mixed `"title + URL"` shares, text, and images directly from Android's system share sheet (`POST /share` handled by the service worker).

### Organization, Notes & Todos

- **Inline Quick Notes & Workflow Status:** Add personal notes directly on link cards without opening a modal, and track stages (`★ Shortlisted`, `📌 Follow up`, `✓ Done`, `✕ Passed`).
- **Comparison Table View (`Cards | Table`):** Switch any filtered view or tag into a side-by-side comparison table with inline note editing and status dropdowns (works cleanly on both desktop and mobile).
- **Sites / Portals Filter:** Automatically groups saved links by domain (e.g. `99acres.com`, `magicbricks.com`, `github.com`) in the sidebar.
- **Interactive card checklists:** `- [ ]` and `- [x]` lines render as real clickable checkboxes directly inside timeline cards and the detail modal, complete with a live `X/Y done` progress pill.
- **Snooze / "Remind me":** Snooze any item until Tomorrow, This Weekend, or Next Monday—it hides from **All** (and lives in **Snoozed**) until due, then resurfaces at the top.
- **Smart Views:** One-click sidebar filters for **Untagged**, **Videos to Watch**, **PDFs**, and **Snoozed**.
- **Tag Manager & Public Shareable Collections:** Rename, merge (`#js` + `#javascript`), or delete tags across all items from the sidebar, and publish any tag as a read-only public neobrutalist page (`/s/<slug>`) to share with friends.
- **Universal Import & Export:** Drop or paste **Browser Bookmarks HTML** (Chrome, Firefox, Safari, Edge), **Raindrop.io CSV**, **Pocket CSV/HTML**, **Stash JSON**, or **Markdown/Text links** with duplicate detection and batch progress—and export your library as **JSON**, **Bookmarks HTML**, **CSV**, or **Markdown** (download or copy).
- **Rich multi-line notes & colored tags:** Multi-line notes get a framed paper card with a bold lead line and styled bullets; `#tag` pills get deterministic pastel neobrutalist colors across cards and the sidebar.
- **Smart retrieval:** Instant search (`/`) automatically switches to **All** so nothing is missed, highlights matches across titles, notes, URLs, descriptions, and tags, and groups items into `★ Pinned` + day buckets (or `A to Z`).
- **Trash & bulk actions:** Multi-select (`☑ Select` or `Shift/Cmd/Ctrl + Click`) with bulk pin, archive, tag, and delete; confirmation modals for delete/empty trash; 30-day automatic trash purge via Convex cron.

### Encrypted Vault

- **Password-protected private vault:** Open the **🔒 Vault** entry in the sidebar (or the header vault button / command palette) to unlock an encrypted space for sensitive links and notes.
- **Zero-knowledge by design:** The passphrase never leaves the browser. A random data encryption key (DEK) is wrapped with an Argon2id-derived key and stored with the vault record; items are AES-GCM-256 encrypted client-side before sync. Convex only ever stores ciphertext.
- **Safe defaults:** Vault is local-only (no server metadata fetch), decrypted items never touch the offline cache, auto-locks after 5 minutes of inactivity or when the tab is hidden, and vault trash auto-purges after 30 days.

### Offline, Images & UX

- **Offline-first:** Real `navigator.onLine` detection plus a clickable header connection dot to toggle offline queue mode manually. Offline saves carry a `⏳ queued` badge and flush automatically when back online.
- **Client-side image pipeline:** Rejects files over 10 MB, resizes to max `1600 px` on the longest side, encodes to WebP (`0.8` quality), and uploads to Convex file storage (toggleable in Settings).
- **Neobrutalist polish:** Light mode default, Dark & Auto themes, 5 accent colors, Comfortable/Compact density, Lenis smooth scrolling, bold Lucide icons, instant hover tooltips, and full `prefers-reduced-motion` support.

---

## 🌐 Smart Link Intelligence

Stash classifies saved URLs and enriches them server-side (`convex/metadata.ts`) with specialized badges, favicons, and inline viewers in the detail modal:

| Link Type          | Example                                         | Card & Metadata                                                | Detail Modal                                                |
| :----------------- | :---------------------------------------------- | :------------------------------------------------------------- | :---------------------------------------------------------- |
| **▶ YouTube**      | `youtube.com`, `youtu.be`, `shorts`             | oEmbed title & channel, play overlay, `⏱ M:SS` timestamp badge | Embedded `youtube-nocookie.com` player at saved timestamp   |
| **♫ Spotify**      | `open.spotify.com/track\|album\|playlist`       | Title & cover art via Spotify oEmbed                           | Embedded Spotify player                                     |
| **▶ Vimeo**        | `vimeo.com/<id>`                                | Title, author & thumbnail via Vimeo oEmbed                     | Embedded Vimeo player                                       |
| **Figma**          | `figma.com/file\|design\|proto\|board`          | Distinct Figma badge & OG preview                              | Embedded interactive Figma viewer                           |
| **GitHub**         | `github.com/<owner>/<repo>`                     | `★` Stars, language, license, description & social card        | Full summary + hero social preview                          |
| **𝕏 / Twitter**    | `x.com/<user>/status/<id>`                      | Author `@handle`, post text & attached photo (`fxtwitter`)     | Full post + media preview                                   |
| **Y Hacker News**  | `news.ycombinator.com/item?id=...`              | Title, `▲` score, comment count & author                       | Full post details                                           |
| **Stack Overflow** | `stackoverflow.com/questions/<id>`              | Question title, `▲` score, `✓` answered count & tags           | Full summary                                                |
| **npm & PyPI**     | `npmjs.com/package/...`, `pypi.org/project/...` | Package version, license & description                         | Copyable `npm install` / `pip install` block                |
| **Wikipedia**      | `*.wikipedia.org/wiki/<title>`                  | Clean REST summary extract & thumbnail                         | Summary + hero image                                        |
| **Reddit**         | `reddit.com/r/<sub>/...`                        | `oEmbed` post title or clean `r/<sub>` fallback + favicon      | Summary & link                                              |
| **📄 PDF**         | `*.pdf`                                         | Framed PDF document sheet card preview                         | Full-height PDF viewer + Google Docs viewer fallback toggle |
| **🖼 Direct Image** | `*.png`, `*.jpg`, `*.webp`, `*.gif`             | Renders image directly in card                                 | Full-size image viewer                                      |
| **🌐 Any Webpage** | Blogs, docs, articles                           | Open Graph / Twitter / `<title>`, description & favicon        | Hero preview + 1-click **Live webpage preview** toggle      |

---

## 🚀 Quick Start (Under 5 Minutes)

### Prerequisites

- **Node.js 18+** and **npm**
- A free **[Convex](https://convex.dev)** account

### 1. Clone and install

```bash
git clone https://github.com/your-username/stash.git
cd stash
npm install
```

### 2. Provision your Convex backend

```bash
npx convex dev
```

Sign in when prompted. Convex creates your project, generates `convex/_generated/`, pushes the schema/functions/crons, and writes `VITE_CONVEX_URL` to `.env.local`.

### 3. Start the frontend

In a second terminal:

```bash
npm run dev
```

Open the local URL (usually `http://localhost:5173`).

### 4. Create your owner account

1. On first launch, create your username and password (`8+` characters).
2. The **first account** becomes the owner; sign-ups lock automatically afterward.
3. On the welcome screen, optionally check **Explore with sample items** (or toggle **Load / Unload sample items** anytime in **⚙ Settings**).

---

## ☁️ Deploy to Production

### 1. Deploy Convex

```bash
npx convex deploy
```

Copy your production deployment URL (e.g. `https://your-app.convex.cloud`).

### 2. Deploy the Frontend

Deploy `dist/` to **Vercel**, **Netlify**, or **Cloudflare Pages**:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `VITE_CONVEX_URL=https://your-app.convex.cloud`

### 3. Install as a PWA

- **Android Chrome / Desktop Chrome & Edge:** Click the in-app **Install** banner or use your browser's **Install app** menu.
- **iOS Safari:** Tap **Share → Add to Home Screen**.
- **Known platform limit:** Web Share Target (`share_target` in the manifest) works on **Android Chrome** for installed PWAs. **iOS Safari does not support Web Share Target**—use the capture bar or paste button on iOS.

---

## ⌨️ Keyboard & Touch Shortcuts

| Shortcut / Gesture     | Action                                                            |
| :--------------------- | :---------------------------------------------------------------- |
| `/`                    | Focus **Search everything** (auto-switches to `All`)              |
| `N`                    | Focus **Quick capture**                                           |
| `Shift + Enter`        | Expand multi-line note & todo composer (`Ctrl/⌘ + Enter` to save) |
| `Ctrl/⌘ + V`           | Paste link, text, or image anywhere on the page                   |
| `Ctrl/⌘ + K`           | Open **Command palette**                                          |
| `J` / `K`              | Navigate next / previous card                                     |
| `Enter`                | Open focused card's detail modal                                  |
| `Space`                | Toggle selection on focused card                                  |
| `P` / `A` / `E`        | Pin, archive, or edit focused card                                |
| `Delete` / `Backspace` | Move focused card to Trash (with confirmation)                    |
| `Right-click`          | Open card context menu (desktop)                                  |
| `Swipe →` / `Swipe ←`  | Pin / Archive card (touch devices)                                |
| `Esc`                  | Close modal, menu, selection, or clear search                     |
| `?`                    | Open shortcuts reference                                          |

---

## 🧱 Architecture

```text
convex/
  schema.ts          # users (with owner/member role), items, settings, collections tables
  auth.ts / users.ts # @convex-dev/auth username/password + MAX_USERS / owner-role gate
  items.ts           # CRUD, full-text search, snooze, tag rename/merge/delete, bulk ops, trash purge
  collections.ts     # Public shareable tag collections (/s/<slug>)
  metadata.ts        # Server-side action: specialized APIs + OG/HTML parser (5s timeout)
  files.ts           # Owner-only Convex file storage upload URL generator
  settings.ts        # Per-user theme, accent, density, sort, auto-tagging & domain rules
  crons.ts           # Daily cron purging items trashed > 30 days ago
  seed.ts            # Opt-in sample data loader/unloader (demo & clearDemo)

src/
  sw.ts              # Workbox precache + POST /share PWA share_target handler
  lib/
    dataLayer.ts     # Single client-side read/write seam (for future Vault encryption)
    offlineQueue.ts  # IndexedDB (idb) offline queue, recent cache & share payloads
    linkKinds.ts     # Specialized URL classifier (14 link types)
    autoTag.ts       # Kind-based & user-defined domain auto-tagging rules
    importExport.ts  # Auto-detecting HTML/CSV/JSON/MD importer & 4-format exporter
    youtube.ts       # YouTube ID & ?t= timestamp parser
    images.ts        # 10 MB validation, max 1600 px resize & WebP encoding
    group.ts         # Pinned/snooze sorting, smart view predicates & day/A-Z grouping
    search.ts        # Client-side filtering & safe <mark> highlight splitting
    url.ts           # URL detection, multi-URL splitting, normalization & inline #tag extraction
  hooks/             # useItems, useCapture, useOfflineQueue, useSettings, useSwipe, useHotkeys
  components/        # Header, Sidebar, CaptureBar, BulkBar, Timeline, ComparisonTable, ItemCard, ResurfaceCard, PublicCollectionView
  sheets/            # DetailSheet, EditSheet, SettingsSheet, TagManagerSheet, ImportExportSheet, CommandPalette, Onboarding, Help
```

> **Future-ready Vault seam:** All item content reads and writes route through [src/lib/dataLayer.ts](src/lib/dataLayer.ts), making it straightforward to layer client-side AES-GCM encryption later without touching UI components.

---

## 🛠 Scripts

| Command             | Description                                                                 |
| :------------------ | :-------------------------------------------------------------------------- |
| `npm run dev`       | Start Vite dev server                                                       |
| `npm run build`     | Typecheck (`tsc -b`) and build production bundle + service worker (`dist/`) |
| `npm run preview`   | Preview production build locally                                            |
| `npm run typecheck` | Run TypeScript typechecking (`tsc -b --noEmit`)                             |
| `npm run lint`      | Run ESLint across the repo                                                  |
| `npm test`          | Run Vitest unit test suite                                                  |

---

## 🔧 Troubleshooting

- **`No CONVEX_DEPLOYMENT set` or missing `VITE_CONVEX_URL`:** Run `npx convex dev` once in the project root so Convex generates `.env.local` and `convex/_generated/`.
- **`Sign-ups are disabled on this single-user Stash instance`:** Stash locks registration after the owner account is created. To add another account temporarily, run:
  ```bash
  npx convex env set ALLOW_SIGNUP true
  # create account, then lock it again:
  npx convex env remove ALLOW_SIGNUP
  ```
- **Live webpage preview shows a blank box in the detail modal:** Some sites send `X-Frame-Options: DENY` or `frame-ancestors` headers. Use **↗ Open** to open them in a new tab (or **Blocked? Try Docs viewer** for PDFs).
- **Images won't upload:** Ensure **Settings → Image storage** is **On** and the image is under **10 MB**.
- **Android share sheet doesn't list Stash:** Make sure the app is installed as a PWA from Chrome over HTTPS (not just bookmarked).

---

## 📄 License

MIT - see [LICENSE](LICENSE).

---

<p align="center">
  Created by <strong>Hariharen</strong> · <a href="https://hariharen.space">hariharen.space</a>
</p>
