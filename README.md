# Deltablock static prototype

Clickable HTML prototype of the Deltablock client portal. Sample data only (`js/data.js`); changes you make while clicking
around (invites, tickets, sign-up links, requests) are kept in your browser's localStorage.

Start at `login.html` and pick a role in "Prototype: sign in as": client, multi-company client, guest or admin.
Every page uses the same sidebar and top bar from `js/app.js`; each role gets its own menu and landing page.

After changing a page's classes run `npm run build` to rebuild `css/style.css`.


## Update: company-based Team, admin workflows and permissions

Static prototype (HTML, Tailwind, vanilla JS, localStorage). Nothing here is a production security boundary: permissions, sign-up, "email" and passwords are simulated in the browser. No email is sent and passwords are neither stored nor checked.

- **Permissions** live in `js/app.js` (`App.can`, `App.resolve`). Company access (`people[].companies`) and Team-management rights (`people[].manages`) are separate. Menus, direct URLs, buttons and the mutation functions (`App.inviteMember`, `App.createCompany`, `App.reviewProfile`, ...) all use the same checks.
- **Team** belongs to a company: everyone with access to a company sees the same list; only company managers and admins change it.
- **Companies** can be added by admins (`companies.html`); companies without feeds show "Not available" instead of invented numbers.
- **Sign-up links** are company-based (no name/email); registration rejects existing emails case-insensitively.
- **Profile changes** are stored as review records (`dbt-profile-reviews`) and applied only when an admin approves (`profile-reviews.html`).
- **Add admin** creates a pending admin with a setup link on `users.html`.
- Saved data from earlier versions is migrated in place (`migrate()` in `app.js`); nothing is reset automatically. To start clean, run `Object.keys(localStorage).filter(k=>k.startsWith('dbt-')&&k!=='dbt-theme-v2').forEach(k=>localStorage.removeItem(k))` in the browser console.
- Build CSS: `npm install && npm run build`. Run locally: `python3 -m http.server 8000`, then open `http://localhost:8000/login.html`.


## Update: client feedback round 4

- **Company profile**: read-only by default; managers get *Edit profile* (modal). Current vs proposed table and admin review workflow unchanged. Guests and non-managers are read-only.
- **Market activity**: stacked daily volume (Deltablock + other participants = total market) with market price, plus six metrics. Figures are pinned to `KPI` and `MARKET` in `js/data.js`. Active trading partners removed here and on Overview.
- **Peer comparison**: range charts with 3 months / 6 months / 1 year (derived from the 30-day sample data).
- **Statements & Subscription**: one sidebar item. Statements and invoices first, then the Subscription overview (contracted services, targets, term and renewal; no contract document). `subscription.html` redirects here. Plans never change navigation.
- **Profile menu**: the signed-in name opens My account, Company profile, Team, Data health (admins only), the dark/light switch and Sign out, filtered by role.
- **Medians**: Median spread and Median daily volume are calculated from daily observations. Trade history keeps its share-weighted Average price.
- **Market activity** opens with Spread, Market depth (illustrative sample) and Time in market (same figure as Overview).
- **Team** list first with *Invite someone* modal; **Admin Subscriptions** table first with an Edit side panel; **Companies** without Total volume; **Trade history** totals above filters.
- **Support tickets**: statuses Needs our reply / Waiting on client / Resolved (older saved `await`/`prog` are migrated); admin Status + Company filters.
- **Guests**: read-only Overview, Market activity, Trade history, Peer comparison, Reports, Company profile; no Statements, Team, Subscription, Support.
- **My account** (`account.html`, opened from your name in the top bar): own name, email, password. Passwords remain a simulation (sign-in still does not check them).


## Update: client feedback round 7

- **Data date, period and time zone** on Overview, Market activity, Trade history and Peer comparison, with a delayed-feed warning. `elite` is now an SGX Catalist company (S$0.245, SGD, Singapore time).
- **Page states**: Overview, Market activity, Trade history, Peer comparison, Reports and Statements have a "Prototype: preview this page as" switch at the bottom (Normal / Loading / Error / Empty), or add `?state=loading|error|empty` to the URL. Reports for a company with nothing published shows the empty state.
- **Market activity chart** is drawn at its real pixel size, and Deltablock volume also has its own scale panel.
- **Admin inside a company**: opening a company shows that company's pages in the menu, with links back to Admin overview and All companies. Admins can correct company details (Company profile → Edit details, applied straight away).
- **Target status** on Companies and Admin overview (last 30 days).
- **Subscriptions panel**: contract targets, one row per service, status Active / Ending / Ended.
- **Publish documents** (`publish.html`, admin): publish a report or statement PDF to a company. Files are kept in the browser (1 MB limit).
- **Trade history**: pages, totals and CSV export follow the filters; labelled as Deltablock's trades.
- Wording: Company manager / Colleague everywhere; ticket statuses for clients; peer position as "higher than N of M peers"; auth pages share one layout.
