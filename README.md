# Stash

A fast, neobrutalist, self-hosted save-for-later app for links, notes, and images. Designed as a clean replacement for the "WhatsApp self-chat as a clipboard" habit. Each user brings their own free [Convex](https://convex.dev) backend.

## Features

- **Instant capture:** Paste anywhere (`Ctrl/Cmd+V`), drag & drop files, type in the persistent capture bar, or share from Android via the PWA Share Target.
- **Smart detection:** URLs become links (with server-side Open Graph / Twitter / `<title>` metadata fetching), text becomes notes (with tappable `- [ ]` checklists), and images are resized to max 1600 px WebP and stored in Convex file storage.
- **Offline-first:** Saves made offline queue in IndexedDB (`idb`) and sync automatically when back online, with a live header connection indicator and `queued` badges.
- **Fast retrieval:** Instant search (`/`), library filters (`All`, `Unread`, `Links`, `Notes`, `Images`, `Pinned`, `Archived`, `Trash`), `#tag` chips, day grouping with Pinned first, and sorting (`New`, `Old`, `A–Z`).
- **Tactile UX:** Light mode default + Dark mode, 5 accent colors, Comfortable/Compact density, touch swipe (right to pin, left to archive), multi-select bulk bar, Command Palette (`Ctrl/Cmd+K`), and keyboard shortcuts (`?`).

---

## Setup in Under 5 Minutes

### 1. Clone and install
```bash
git clone <your-repo-url> stash
cd stash
npm install
```

### 2. Create your free Convex backend
```bash
npx convex dev
```
This prompts you to sign in to Convex, creates a project, generates `convex/_generated/`, and writes `VITE_CONVEX_URL` to `.env.local`.

### 3. Start the app locally
In a second terminal:
```bash
npm run dev
```
Open the local URL shown by Vite.

### 4. Create your owner account
On first launch, Stash shows **Create your owner account**.
- The **first account** created becomes the owner.
- After that, sign-ups are automatically disabled on your backend.
- To allow additional sign-ups later, set `ALLOW_SIGNUP=true` in your Convex environment variables (`npx convex env set ALLOW_SIGNUP true`).

### 5. Deploy to production
1. Deploy your Convex backend:
   ```bash
   npx convex deploy
   ```
   Copy the production deployment URL (e.g. `https://your-app.convex.cloud`).
2. Deploy the frontend to **Vercel**, **Netlify**, or **Cloudflare Pages**:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variable: `VITE_CONVEX_URL=https://your-app.convex.cloud`

### 6. Install the PWA
- **Android Chrome / Desktop Chrome & Edge:** Tap the in-app **Install** banner or use the browser's **Install app** menu.
- **iOS Safari:** Tap **Share → Add to Home Screen**.
- **Known limit:** The Web Share Target (`share_target` in the manifest) works on **Android Chrome** for installed PWAs. **iOS Safari does not support Web Share Target**—use the paste button or capture bar on iOS.

---

## Scripts

- `npm run dev` — Start Vite dev server
- `npm run build` — Typecheck and build production bundle (`dist/`)
- `npm run typecheck` — Run TypeScript typechecking (`tsc -b --noEmit`)
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests

Optional dev-only sample data (after signing in):
```bash
npx convex run seed:demo
```

---

## Troubleshooting

- **"No CONVEX_DEPLOYMENT set" or missing `VITE_CONVEX_URL`:** Run `npx convex dev` once in the project root so Convex creates `.env.local` and `convex/_generated/`.
- **"Sign-ups are disabled":** Stash is single-user by design. If you need to create another account, run `npx convex env set ALLOW_SIGNUP true`, sign up, then unset it (`npx convex env remove ALLOW_SIGNUP`).
- **Share sheet doesn't show Stash on Android:** Make sure you installed the PWA from Chrome (not just bookmarked) over HTTPS, and wait a few seconds for WebAPK registration.
- **Images won't upload:** Check **Settings → Image storage** is **On**, and verify the image is under 10 MB.
