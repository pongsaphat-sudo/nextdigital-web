# NextDigital — Website

Marketing site for **NextDigital Co., Ltd.**, a Thai IT/AI consulting and
software development company serving SMEs across Thailand.

- **3 languages:** Thai (default), English, Chinese — routed as `/th`, `/en`, `/zh`
- **Design:** Corporate Tech — dark, blue/cyan-accented single-screen home experience
  (rotating 3D globe with real geographic data, zooms into Thailand → Bangkok);
  lighter content pages (About, Services, Portfolio, Articles, Contact) for readability
- **Stack:** Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS v4 ·
  next-intl v4 · Zod · Three.js / React Three Fiber / drei (home page globe)

## Running locally

Node 20.9+ is required. On this machine Node is a portable install, so add it to
`PATH` first:

```bash
export PATH="/c/Users/nus_5/AppData/Local/node-portable/node-v20.18.0-win-x64:$PATH"

npm install        # first time only
npm run dev        # dev server (http://localhost:3000)
npm run build      # production build
npm run start      # serve the production build
npm run lint       # eslint
```

## Project structure

```
src/
  app/
    [locale]/
      page.tsx            # home — single-screen 3D globe experience, own nav (no shared header/footer)
      (site)/             # About, Services, Portfolio, Articles, Contact, legal — share Header/Footer
    api/lead/route.ts      # lead form endpoint (validation, rate-limit, Turnstile, webhook)
    sitemap.ts, robots.ts
  components/
    home/                  # HomeExperience (nav + panel dock), GlobeMap, EarthGlobe (R3F scene)
    Header, Footer, cards, forms, sections, ui/  # shared across (site) pages
  i18n/                    # next-intl routing / navigation / request config
  lib/                     # site config, sample data, Zod schemas, SEO helper
messages/                  # th.json / en.json / zh.json, kept in sync (same key set)
```

## The home page globe

`src/components/home/EarthGlobe.tsx` renders a real Three.js/React Three Fiber
scene (dynamically imported, client-only): a textured sphere generated at
runtime from real land-boundary data (`world-atlas` + `topojson-client`, not a
photographic texture), with lat/lon-accurate pins for Thai cities and Bangkok
districts rendered via `@react-three/drei`'s `<Html>` (crisp regardless of
zoom, auto-occluded behind the sphere). Clicking "Thailand" rotates the globe
to face Bangkok and dollies the camera in; clicking the Bangkok pin zooms in
further to district level — all on the same globe, no map-swap.

## Configuration (`.env.local`)

Copy `.env.example` → `.env.local`. Everything is optional for local dev;
integrations stay dormant until their values are set.

| Variable | Purpose |
| --- | --- |
| `GOOGLE_SHEETS_WEBHOOK_URL` | Apps Script webhook that appends leads to a Sheet. Unset → leads are logged server-side. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile spam protection (set both to enable). |
| `NEXT_PUBLIC_GTM_ID` / `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_META_PIXEL_ID` / `NEXT_PUBLIC_CLARITY_ID` | Analytics — each loads only when its id is present. |

## Pre-launch checklist

Placeholder values that must be replaced before going live (see `src/lib/site.ts`):

- [ ] **Company email** — `siteConfig.email` is a placeholder; confirm the real inbox.
- [ ] **LINE OA link** — `siteConfig.lineUrl` is a placeholder; use the real add-friend URL.
- [ ] **Case studies & articles** — sample content lives in `src/lib/data.ts`; replace with real client work (with permission) and real blog posts.
- [ ] **Social links** — `siteConfig.social` point to bare domains.
- [ ] **OG image** — add `public/og.jpg` (1200×630) and reference it in metadata.
- [ ] **Analytics + lead sink + Turnstile** — fill in the env vars above.

## Notes

- `middleware.ts` uses the next-intl convention; Next 16 prints a "middleware → proxy"
  deprecation warning, which is expected and harmless (next-intl still targets `middleware`).
- Root `/` always redirects to `/th` (locale auto-detection is disabled).
- `dev-server.cjs` + `.claude/launch.json` exist only to drive the local preview tool; they are not used in production.
