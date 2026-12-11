# Architecture

## Folders
- `src/routes` — thin route files (TanStack file routes). `src/routeTree.gen.ts` is generated.
- `src/app` — providers, layouts (SiteHeader/Footer, HeaderControls, ComingSoonPage), language sync, PWA registration.
- `src/design-system` — themes (data), ThemeProvider, effects (EffectsProvider, particles, confetti), signature components, `3d/` Spline wrappers.
- `src/features/<module>` — `landing`, `auth`, `app` (shell, dashboard, profile/settings), `celebrations`, `invite`.
- `src/lib` — i18n, auth schemas, datetime (Intl time-zone helpers), ics, site/publicUrl, flags, sound, countdown.
- `src/locales/{es,en}/<namespace>.json` — namespaces: common, landing, design, app, celebrations.
- `drizzle/migrations` — applied SQL migrations (never edit applied ones).

## Routes
| URL | Access |
|---|---|
| `/` landing, `/join`, `/legal/privacy`, `/legal/terms` | public |
| `/design` | dev only (404 in production) |
| `/auth/login`, `/auth/signup`, `/auth/reset` | public |
| `/app`, `/app/celebrations`, `/app/celebrations/new`, `/app/celebrations/:id?tab=`, `/app/games`, `/app/profile`, `/app/settings` | signed-in full accounts (client-side gate in `app/route.tsx`) |
| `/app/admin` | signed-in administrator only; UI and `admin_overview` both check the server-stored role |
| `/app/secret-santa`, `/app/secret-santa/:id`, `/app/secret-santa/join/:code` | signed-in full accounts |
| `/app/white-elephant`, `/app/white-elephant/:id` | signed-in hosts |
| `/we/join?code=`, `/we/play/:gameId`, `/we/rejoin/:token`, `/we/screen/:code` | players without accounts (seat key on device) / big screen |
| `/app/cards`, `/app/cards/:id` | signed-in full accounts |
| `/c/:token` | anyone with a valid published card link |
| `/i/:token` | anyone with a valid personal invitation token |

## Database (all tables RLS on)
| Table | Who can access |
|---|---|
| profiles | own row select/update |
| user_roles | own rows select; no client writes |
| celebrations | owner + hosts/cohosts select/update; insert as self; delete owner only |
| celebration_members | hosts select; owner removes cohosts; cohosts added via `add_cohost` RPC |
| celebration_guests, celebration_agenda, celebration_tasks, invitation_responses | hosts/cohosts of that celebration (full CRUD) |
| celebration_invitations | hosts/cohosts (draft + published design); guests get `published` via `get_invitation_by_token` |
| ss_groups | organizer + participants read; organizer edits while open; status/owner/join_code only changed by `ss_run_draw` (trigger) |
| ss_participants | organizer + participants read; join via `ss_join`; leave/remove only while open |
| ss_exclusions | organizer only, while open |
| ss_assignments | SELECT only, giver only; written only by `ss_run_draw` |
| ss_wishlist_items | owner CRUD; read also by the person assigned to give to them |
| we_games | host SELECT/DELETE own; everything else via `we_*` RPCs |
| we_players, we_gifts, we_events | no client access; read/written only by `we_*` SECURITY DEFINER RPCs |
| magic_cards | owner SELECT only; writes via `mc_save`/`mc_publish`/`mc_regenerate`/`mc_revoke`/`mc_delete` |
| magic_card_links | no client access (sha256 token hashes); read via `mc_read` |
| guest_invite_tokens, rsvp_rate_limits | no client access (no grants, no policies) |

Helpers (SECURITY DEFINER, search_path set): `has_role`, `is_celebration_host`.
RPCs: `create_guest_link` (stores sha256 hash, returns raw 32-byte hex token once; revokes previous), `revoke_guest_link`, `guest_link_status`, `add_cohost`, `list_cohosts` (authenticated); `get_invitation_by_token`, `submit_rsvp` (anon + authenticated; returns only the guest's own data; plus-ones clamped; length limits; 20 calls/token/hour).
Admin: `admin_overview` (authenticated, `has_role(auth.uid(), 'admin')` enforced inside the SECURITY DEFINER RPC) returns only aggregate counts, recent profile names/roles and recent celebration metadata; no anon grant and no client role writes.
Secret Santa RPCs: `ss_group_by_code`, `ss_join`, `ss_check_draw`, `ss_run_draw` (row lock, all-or-nothing, randomized augmenting-path matching), `ss_draw_summary`.
Tokens expire at max(now+30 days, event+7 days).

## Data flow
Browser Supabase client + TanStack Query hooks in `src/features/celebrations/api.ts`. Times stored as UTC `timestamptz` plus the celebration's IANA `timezone`; forms convert wall time ↔ UTC with `src/lib/datetime.ts`.

## Phase 2 live games
- Trivia: `src/features/trivia`, `tq_*` RPCs, migration 0017, `/app/trivia` hosts and `/trivia/join|play|screen` guests/screen.
- Bingo: `src/features/bingo` (rules, symbols, validated API snapshots, pages), ES/EN bingo namespace; `/app/bingo` + `/app/bingo/:id` signed-in hosts, `/bingo/join?code=`, `/bingo/play/:gameId`, `/bingo/screen/:code` public guests/screen. List uses loader + suspense query; live views poll 1.5 s.
- `bg_games`: owner-only SELECT/DELETE; all writes via host-checked RPCs. `bg_players`: no direct client access; hashed 32-byte seat keys. `bg_*` SECURITY DEFINER functions have fixed search_path and explicit grants; private helpers cannot be called directly.
- Join creates a randomized 24-picture card + free centre, caller retains seat key on device. Draws/marks/claims serialize on the game row; host moves check version. Server checks called pictures and completed lines and assigns each winner once. Screens omit cards, keys and join codes after start. Picture ordering (0..39) is stable and bilingual; changes must preserve IDs.
- Games hub lists all four built game types and real rooms, with disabled coming-soon entries only for unbuilt modes.

## Phase 2 party games / standings / TV
- `src/features/party`: pure config/tie rules, validated RPC/query API, shared host/guest pages for wheel/voting, standings/TV views and display-only wheel wrapper. Thin routes under `/app/challenge-wheel`, `/app/voting`, `/app/leaderboards`, `/app/party-tv`, `/party/join|play|screen`. ES/EN party namespace.
- Migration 0020: pg_games owner SELECT/DELETE; pg_players/pg_rounds/pg_votes no direct client access; fixed-search-path SECURITY DEFINER public guest RPCs require hashed seat. Internal snapshot/player helpers revoked from caller roles. All host moves lock game/check version; votes lock game and unique(round,player) prevents duplicates. Scores/segments never supplied by clients.
- `party_screens` and `party_leaderboards` filter every UNION branch by authenticated owner; no anon EXECUTE. Unlike games remain separate, not aggregated by guest display name.
- `WheelDisplay` uses server segment; desktop Full TV scene waits ready/framed then animates each round once. GameCenterScene onUnavailable forwards load/no-WebGL failure to a real drawn wheel. Mobile/Soft/Minimal do not mount 3D. No PII inside scene messages; scene failure never blocks gameplay.

## Verified billing and durable cleanup
- src/lib/billing.functions.ts derives customer identity from requireSupabaseAuth; billing.server.ts talks to RevenueCat with server-only credentials. Browser SDK supplies offerings/checkout, not authorization. Database billing_entitlements is owner-read/service-write; triggers use fresh, unexpired rows and per-owner advisory locks.
- Database photo_cleanup_jobs is written only by deletion triggers. Authenticated cleanup.functions.ts reads own jobs before loading the privileged client; bucket/folder allowlists and durable retries prevent arbitrary storage deletion and lost references.
- AppShell initial preference gate and preference-sync helper prevent applying the stored profile and persisting an obsolete language in the same render cycle.
