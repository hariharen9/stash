# Stash v1 Spec (working title)

A fast, polished, open-source save-for-later app. Replaces the "WhatsApp self-DM as a clipboard" habit. Self-hosted: each user brings their own free Convex backend.

**Reference mock:** `stash-mock.html` is the visual and behavioral source of truth for the UI. Keep its look, spacing, copy and animations; port it to React components and replace its local storage with Convex.

## 1. Product principles

1. **Capture in under 2 seconds.** From intent to saved, with minimal taps or keystrokes.
2. **Retrieval beats capture.** Instant search and a clean timeline. A save app is only good if you can find things later.
3. **Never lose a save.** Offline queue, optimistic UI, retries.
4. **Small core, done perfectly.** No feature creep. No folders, no AI, no collaboration.
5. **The UI is the product.** Neobrutalist, fast, and delightful on both phone and desktop.

## 2. Scope

**In v1**

- Save text, links and images
- Instant search, timeline, filters by type and tag
- Pin, archive, simple tags, read/unread, Trash with restore, multi-select, sort, detail view with checklists, command palette, swipe gestures, resurface, onboarding and install banner
- Single-user accounts, PWA with share target, offline capture queue
- Painless self-host setup

**Out of v1 (non-goals)**

- Encryption or a vault (parked; see Future)
- Videos or large files
- Folders, nested collections, sharing or collaboration
- AI features (planned as a later phase, see section 13)
- Native mobile and desktop apps (later)

## 3. Suggested stack

The backend is decided. The rest are recommendations and can be swapped.

- **Backend:** Convex (database, functions, file storage, realtime sync)
- **Auth:** Convex Auth (email/password and/or Google or GitHub)
- **Frontend:** React + TypeScript + Vite
- **Styling:** Tailwind CSS with custom neobrutalist design tokens
- **PWA:** vite-plugin-pwa (manifest, service worker, offline shell)
- **Local state and offline queue:** IndexedDB (e.g. via `idb`)

## 4. Data model

**items**

- `ownerId`: user reference
- `type`: `"text" | "link" | "image"`
- `text`: note content (for text items) or optional user note (for links and images)
- `url`: for links
- `title`, `description`, `siteName`, `thumbnailUrl`, `faviconUrl`: link metadata, filled asynchronously
- `imageStorageId`: Convex file storage reference, for images
- `imageWidth`, `imageHeight`, `imageBytes`
- `tags`: array of strings
- `pinned`: boolean
- `archived`: boolean
- `searchText`: denormalized string of text, title, description, url, tags, for search
- `createdAt`, `updatedAt`

**Also on items:** `read` (boolean; false for new saves until opened or marked read) and `trashedAt` (timestamp set when moved to Trash, cleared on restore; items are purged 30 days later).

**Indexes:** by owner and createdAt (timeline); by owner and pinned; Convex search index on `searchText` with filters on `ownerId`, `type`, `archived`.

**settings** (one row per user)

- `imageStorageEnabled`, `theme`, `defaultView`, sort (newest, oldest, A to Z), accent, onboardingSeen, installDismissed

## 5. Core features

### 5.1 Capture

- A persistent capture bar: always visible at the bottom on mobile, top on desktop. Autofocused.
- **Smart detection:** pasted or typed input that is a URL becomes a link item; anything else is a text item; pasted or dropped image data becomes an image item.
- **Paste anywhere:** on desktop, Ctrl/Cmd+V anywhere on the page saves immediately (with an undo toast).
- **Drag and drop** images or text onto the page.
- **Share target (PWA):** receive shared links, text and images from the system share sheet (see PWA limits below).
- **Optimistic UI:** the item appears instantly; sync and metadata fetching happen in the background.
- **Offline queue:** saves made offline are stored in IndexedDB and flushed automatically when back online, with a visible pending indicator. No save may be silently dropped.
- **Duplicate links:** if the same URL already exists, surface it instead of creating a duplicate (offer to bump or open it).

### 5.2 Link metadata

- Fetched by a Convex **action** (server-side, so no CORS issues) after the item is created.
- Parse Open Graph and Twitter tags, `<title>`, meta description, favicon.
- 5-second timeout; on failure fall back to hostname as title.
- Update the item in place when metadata arrives (realtime updates make this feel instant).

### 5.3 Images

- Processed on the client before upload: resize to max 1600px on the longest side, convert to WebP (\~0.8 quality). Target roughly 100-300 KB.
- Reject inputs over a sane limit (e.g. 10 MB) with a friendly message.
- Stored in Convex file storage. Controlled by the `imageStorageEnabled` setting; when off, the capture bar explains that images are disabled and links and text still work.
- Thumbnails in the timeline, full-size in a lightbox.

### 5.4 Retrieval

- **Search:** a prominent search field (focus with `/`). Results update as you type, with highlighted matches. Search across text, titles, descriptions, URLs and tags.
- **Timeline:** newest first, infinite scroll or pagination, grouped by day.
- **Filters:** All, Links, Text, Images, Unread, Pinned, Archived, Trash; tag filter chips.
- Pinned items show in a pinned strip at the top of the timeline.

### 5.5 Organization (light)

- Pin or unpin
- Archive or restore (archived hidden from default view but searchable via filter)
- Tags: add inline, autocomplete from existing tags
- No folders

### 5.6 Item actions

- Copy (text, URL, or image to clipboard) with a one-tap copy button on every card
- Open link in new tab
- Edit text, title and tags
- Delete moves the item to Trash with a 5-second undo toast (see 5.9)

### 5.7 Read state and resurface

- New saves start unread and show a thick left edge on the card. Opening a link or an item marks it read, and a button on each card toggles the state.
- An Unread filter lists items not yet read, with a count.
- A "From your stash" card at the top of All shows one item saved over a day ago, changing daily, with Open and Dismiss.

### 5.8 Detail view

- Tapping a card opens a detail sheet with the full content, timestamp, URL, tags and an Edit button.
- Note lines written as `- [ ]` and `- [x]` render as tappable checkboxes; ticking one updates the note text.

### 5.9 Trash

- Delete sets `trashedAt` and shows a 5-second undo. The Trash filter lists items with Restore and Delete forever, plus Empty trash.
- A scheduled Convex function purges items 30 days after they were trashed.

### 5.10 Multi-select and bulk actions

- A Select chip starts selection mode: tapping cards toggles them and the capture bar is replaced by a bulk bar showing the selected count.
- Bulk actions: pin, archive, add a tag, delete (to Trash), and Done.

### 5.11 Command palette

- Ctrl/Cmd+K, or the ⌘ button in the header, opens a palette that filters commands as you type; Enter runs the first match.
- Commands: go to any filter, filter by a tag, select items, change sort, switch theme, open settings or shortcuts, focus capture.

### 5.12 Sorting

- Newest first (default), oldest first, or A to Z by title or text. Pinned items always come first. The choice is stored in settings.

### 5.13 Gestures, onboarding and connection state

- Touch: swipe a card right to pin or unpin, left to archive or restore. Vertical scrolling is unaffected.
- A first-run welcome sheet lists the four basics (paste anywhere, swipe, search and palette, share target) and shows until the user taps Start stashing.
- After onboarding, a dismissible install banner appears. Its button calls the browser install prompt (`beforeinstallprompt`) or explains the browser menu path.
- A header indicator shows the connection: a green pulsing dot online, an orange hollow dot offline. Offline saves carry a "queued" badge until they sync.

## 6. Auth and self-host setup

- **Single-user by design:** the first account created becomes the owner. After that, new signups are disabled unless `ALLOW_SIGNUP=true` is set in the Convex environment.
- All queries and mutations enforce `ownerId` checks.
- **Setup should take under 5 minutes.** The README must cover: clone the repo, `npm install`, `npx convex dev` / deploy to create the backend, set env vars, deploy the frontend (e.g. Vercel, Netlify or Cloudflare Pages), create the owner account.
- Provide a `.env.example` and a short "Troubleshooting" section.
- Optional: a deploy button or script if feasible later.

## 7. PWA

- Web app manifest: name, icons (including maskable), theme and background colors, `display: standalone`.
- Service worker: precache the app shell so it opens instantly and works offline (read cached recent items, queue saves).
- **Share target:** declare `share_target` in the manifest to accept `title`, `text`, `url` and image files.
- **Known limit:** the Web Share Target API works on Android (Chrome) for installed PWAs, but iOS Safari does not support it. For iOS in v1, rely on the paste button and the capture bar. A native app or Shortcut can cover iOS later.
- Add an in-app install prompt and a short "how to install" hint.

## 8. UI and UX direction

**Look: neobrutalism**

- Thick black borders (2-3px), hard offset shadows, no blur
- Flat, saturated accent colors on an off-white or near-black background
- Chunky, expressive typography (a bold grotesque display face plus a readable body face, and a mono face for URLs)
- Cards that "press down" on tap (shadow collapses) for tactile feedback
- Light mode is the default and the design reference; dark mode is an optional setting

**Feel**

- Fast and snappy: transitions under 150 ms, no layout jumps, skeleton states for metadata
- Mobile-first layout with thumb-reachable capture; comfortable two-column or list layout on desktop
- Keyboard shortcuts on desktop: `/` search, `N` focus capture, `Esc` clear or close, `Cmd/Ctrl+K` command palette (5.11), `J/K` navigate items
- Thoughtful empty states, first-run onboarding (3 steps max), clear error and offline states
- Accessible: sufficient contrast, focus rings, reduced-motion support

**Motion**

- Cards spring in with a short stagger on first load. Afterwards only new or changed cards animate, and removed cards slide out.
- Buttons lift on hover and press down on tap; cards lift on hover (pointer devices only).
- Saving fires a small confetti burst from the Save button.
- Sheets and toasts spring in, loading skeletons shimmer, and the header gains a hard shadow on scroll.
- All motion is disabled when the device requests reduced motion.

## 9. Quality targets

- Time from paste to visible item: under 100 ms (optimistic)
- Search feels instant: results visible within \~150 ms of typing on typical data sizes
- Lighthouse PWA and performance scores in the green
- Zero lost saves in offline and flaky-network testing
- Works on latest Chrome, Safari, Firefox; installable on Android and desktop Chrome and Edge, and Add to Home Screen on iOS

## 10. Build order

1. Scaffold React + Vite and port the mock's design tokens and UI with fake data until it matches the mock; then the Convex schema and single-owner auth
2. Text and link capture, timeline, optimistic UI
3. Link metadata action
4. Search and filters
5. Pin, archive, tags, copy, edit, delete with undo
6. Image capture with WebP processing and storage toggle
7. PWA: manifest, service worker, offline queue, share target
8. Polish pass: animations, shortcuts, empty states, dark mode, accessibility
9. README, setup docs, `.env.example`, open-source license

## 11. Acceptance criteria for v1

- A new user can deploy their own instance from the README in under 5 minutes.
- Pasting a link, text or image saves it with one action and no extra dialogs.
- A saved link gets its title and thumbnail automatically within a few seconds.
- Searching returns matching items instantly across all item types.
- Saves made offline appear in the timeline once back online, with no duplicates.
- The installed PWA opens instantly and accepts shares from Android's share sheet.
- The app looks and feels clearly neobrutalist, closely matching the HTML mock in light mode.

## 12. Future (not in v1)

- **Vault:** an opt-in, client-side encrypted section for sensitive items (separate passphrase, AES-GCM, local search after unlock). To keep this easy later, route all item content reads and writes through a single client-side data layer from day one.
- Browser extension for one-click saving
- Native mobile apps (including iOS share sheet) and desktop apps with global hotkey capture
- Import from WhatsApp and Telegram exports, and bookmark file import
- Optional storage adapters beyond Convex file storage

## 13. AI phase (after v1)

AI features are optional and stay off until the owner adds a model API key as a Convex environment variable, so the app remains free to self-host.

- Auto-tags and a one-line summary for saved links and notes, generated by a Convex action shortly after saving.
- Semantic search using embeddings, blended with keyword search.
- "Ask your stash": a question box that answers from saved items and links to its sources.
- Smarter resurface: older items related to what was saved recently.
- All model calls run server-side in Convex actions. The key never reaches the browser, each feature has its own on/off toggle, and only the content a request needs is sent.
- Vault items (see section 12) are never sent to AI.
- Acceptance: with no key set the app behaves exactly as v1; with a key, auto-tags appear within a few seconds of saving and can be edited or removed.
