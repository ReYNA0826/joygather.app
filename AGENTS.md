<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Host-only AI; OrderedDraft editors.
- Routing is TanStack Router file routes (stack requirement, not React Router); route files in src/routes stay thin and render pages from src/features/<module>.
- Structure: src/app (providers, layouts, PWA registration), src/design-system (tokens, themes, effects, signature components), src/features/<module>, src/locales/{es,en}/<namespace>.json — keeps modules independent.
- All UI text goes through i18next namespaces; server renders Spanish, the browser switches to the saved/detected language after hydration — avoids hydration mismatches.
- Brand colors are HSL CSS variables in src/styles.css overwritten by ThemeProvider from src/design-system/themes/<season>.ts; a new season is a new data file registered in themes/index.ts.
- Animated components read useEffects(): particles only at Full, no movement at Minimal — one place enforces motion preferences.
- Particle canvases cap at 60 particles and pause when the tab is hidden — mobile performance.
- PWA: vite-plugin-pwa generateSW, registered only via src/app/pwa-register.ts (never in preview/dev); page loads handled network-first by public/offline-nav.js with public/offline.html fallback.
- Lazy BelowFold landing sections — mobile performance.

## Celebrations (A4/A5)
- Guests without accounts reach data only through SECURITY DEFINER RPCs keyed by a sha256-hashed token (get_invitation_by_token, submit_rsvp); guest_invite_tokens has no grants/policies — raw tokens are never stored or readable.
- Times are stored UTC + IANA timezone; convert with src/lib/datetime.ts and write .ics in UTC — correct across devices without a date library.
- Guests link an invitation to their account only via claim_invitation (valid token, one account per guest row); a trigger blocks hosts from setting celebration_guests.user_id — no email auto-matching, avoids leaking invitations.
- Re-run scripts/security/rls_check.py after any RLS/RPC change — it proves cross-user and cross-guest isolation.
- Group link (/g/:token, 0038): one code per celebration in celebration_group_links (no client grants), managed by hosts via gl_*; replies only via submit_group_rsvp, which adds a guest with source='open_link' plus a personal /i/ token — the guest list never reaches visitors.

## Accounts (A3)
- Private area lives under src/routes/app/ (route.tsx: ssr:false + beforeLoad getUser, redirects to /auth/login) — user asked for /app/* URLs; session is in browser storage so the gate must be client-side.
- Guest (anonymous) sessions count as signed out everywhere (isFullAccount in src/lib/auth.ts) — anonymous sign-in is reserved for future invite guests.
- One auth subscriber (src/features/auth/AuthListener.tsx) invalidates router/queries; sign-out goes through useSignOut — avoids 401 storms and duplicate listeners.
- Profile language/effects are applied once on app load and written back on change from Profile/Settings — profile is the cross-device source of truth.
- Google button visibility is the GOOGLE_SIGN_IN_ENABLED flag; keep it in sync with the Cloud provider setting — no fake buttons.
- Spline scenes (game-center, jolly, gift-box) run self-hosted in public/scenes/*.html (exported .splinecode + our own controller, same-origin postMessage only) — the public my.spline.design viewer cannot run custom code.
- Spline iframes sit behind src/lib/flags.ts via wrappers (GiftReveal); a CSP must allow cdn.jsdelivr.net + prod.spline.design — drawn fallback always works.
- Shareable links, canonical and og:url go through publicUrl() in src/lib/site.ts — always joygather.app (previews are private), except localhost.

## Phase 1A (Studio, QR, Secret Santa)
- Invitation designs: draft + published jsonb in celebration_invitations; always pass through normalizeDesign() (src/features/invitations/design.ts) — keeps old/hand-edited data valid and blocks unreadable colour combos.
- Guest QR codes are generated in the browser from the one-time link (qrcode package) and never stored — the raw token must not persist.
- Secret Santa draw only via ss_run_draw (SECURITY DEFINER, row lock, all-or-nothing); assignments have no write grants and are readable only by the giver — organizer must never see pairs.
- Santa RLS helpers use only auth.uid(); no granted helper takes a user id — blocks draw reconstruction.
- Supabase default privileges grant broad table rights to authenticated, so protect columns with triggers, not column GRANTs.
- Share actions use src/features/sharing (wa.me / sms: / mailto: / navigator.share / QR) sent from the user's own apps; messages carry public facts and a link only — no backend sending, never private data.
- Post-login return: validated ?next= (safeNextPath, authReturnUrl in src/lib/next-path.ts) on auth pages, email and OAuth returns; sessionStorage only a same-tab backup — survives new tabs.

## White Elephant (Phase 1B)
- Magic Cards use owner-only reads and mc_* RPC writes; share tokens are hashed, guest reads expose only published content, and private photos via 60 s signed URLs; unpublish clears the published copy, regenerate rotates only the link — drafts and files must not leak.
- Game state lives only in the database; every move is a we_* SECURITY DEFINER RPC that locks the game row and checks turn + version — the client never decides.
- Players have no accounts: a 32-byte seat key (sha256-hashed in we_players) kept in localStorage; host can reissue it (old key stops working).
- Timer expiry is applied lazily by we_tick inside every state read/move — no cron needed.
- Clients poll every 1.5 s (anon players can't use RLS realtime); screen snapshot never includes history or codes after start.
- Gift photos: private bucket we-photos, written/read only through server functions after the seat key is checked.
- Scale checks: scripts/scale/scale_30.sql impersonates users via request.jwt.claims and ends in RAISE EXCEPTION so every row rolls back — re-run after changing we_*/ss_* RPCs.
- elephant/rules.ts mirrors server rules for UI hints; change both.

## Memories & notifications
- Memory access = is_celebration_participant (host or guest with linked account); photos at celebration-memories/<celebration>/<author>/… — storage rules check both folders.
- Notifications are created only by SECURITY DEFINER triggers (RSVP, celebration date/place change, new memory); users may only change read_at — in-app only, no push/email yet.

- Trivia (tq_*) follows the White Elephant model; correct answer only in reveal snapshots.

- Bingo (bg_*): server locks for draws/marks/claims; seat snapshots show only the caller's card; picture IDs in features/bingo/symbols.ts — no forged winners.

- Party games (pg_*) share a server-locked/versioned host protocol and unique round/player votes; standings and TV queries scope every game type to its owner — prevents duplicate scores, vote changes and cross-owner leakage.
- Public Party TV reads require the exact server-generated screen capability and whitelist display fields at every level; never forward private snapshots wholesale — preserves no-account TV access without exposing protected game data.
- Party TV sends Game Center only server-decided segments after ready and matching show framing; use drawn wheel for reduced effects/mobile or onUnavailable — animation failure cannot block play or expose personal data.
- Phase 3 traditions (jg_*): participant = is_celebration_participant; capsule entries/advent doors have no client grants and dates are enforced only in SECURITY DEFINER RPCs — content cannot leak before its date.

## Billing (Phase 4)
- RevenueCat Web Billing via @revenuecat/purchases-js in the browser only (dynamic import in src/features/billing/revenuecat.ts), appUserId = Supabase user id; public key read from secret REVENUECAT_WEB_API_KEY through getBillingConfig — rotates without code changes. Prices always come from the RevenueCat offering, never hardcoded.

- Billing requires REST v2 production evidence, not old cache; Sandbox stays off without segregated storage — blocks test grants.
- Deletion jobs keep failed cleanup; bucket/folder allowlists block arbitrary deletes.
- Apply saved preferences before private UI; skip initial language write — avoids races.
- Account delete via deleteMyAccount (own id); Joy AI takes ai_take_credit first; refunds server-only.
- Billing gate: environment='production', or 'store_sandbox' (a test purchase RevenueCat reports from app_store/play_store: App Review, TestFlight, Play testers; off with STORE_SANDBOX_PREMIUM=false). Web sandbox never grants Premium; webhook re-verifies via API v2.
