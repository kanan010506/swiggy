# SquadCart — Progress Log

## Project Context
- **Competition**: Swiggy Food for Thought 2.0
- **Team**: Foodies, TIET Patiala
- **Goal**: Live hostel group-order app solving the ₹200 minimum delivery hurdle for solo ₹60–100 student orders.

## Assumptions Made
1. **Hostels & Drop Points (TIET Patiala)**: Seeded 2 hostels — `Hostel J (Jaggi)` with drop point `Hostel J Main Gate` and `Hostel K (Kasturba)` with drop point `Hostel K Main Gate`.
2. **Demo Students**: Keep 4 seeded students (`Aarav Sharma`, `Diya Verma`, `Kabir Singh`, `Mehak Kaur`) in the demo squads. App users sign in independently using a browser-generated SHA-256 student ID; seed students remain available to seed order history and are not selectable identities.
3. **Closer Bonus (DineCash)**: Whoever adds the item that pushes a squad order's subtotal from `< ₹200` to `>= ₹200` earns the **Closer Bonus** (+25 DineCash points).
4. **Item Ownership Rules**:
   - Each `CartItem` stores `addedBy` (student ID) and `addedByName`.
   - Only the owner (`item.addedBy === currentStudent.id`) can edit quantity (`+/-`) or remove their item directly.
   - Other students see locked read-only rows (`Lock` icon + `Qty N` + tooltip `"Added by <name>"`).
   - Same menu items added by different students remain separate lines so each student owns their own quantity.
   - The squad host (`order.creatorStudentId === currentStudent.id`) can remove any item after an inline confirmation step (`Cancel` / `Confirm Remove`).
   - Enforced in both `localSquadStore.updateItem` (owner-only) and `localSquadStore.removeItem` (owner or host) so rules cannot be bypassed from the UI and carry over to Supabase.
5. **Supabase Store (`src/store/supabaseSquadStore.ts`)**:
   - Implemented `SquadStore` using `@supabase/supabase-js` against `students`, `squads`, and `items` tables with an optimistic in-memory cache + Supabase Realtime `postgres_changes` subscriptions so the UI stays synchronous and responsive while syncing live across tabs and devices.
   - Kept owner-only `updateItem` and owner/host `removeItem` enforcement inside `supabaseSquadStore` (matching `localSquadStore`).
   - Auto-seeds `students`, `squads`, and `items` if the database tables are empty on first load, and `resetDemoData()` resets both the local cache and Supabase tables.
   - `src/store/index.ts` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` and automatically falls back to `localSquadStore` if either is missing.
6. **Swiggy MCP Integration**:
   - Backend uses `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) targeting `https://mcp.swiggy.com/food` with OAuth 2.1 + PKCE support (tokens kept server-side).
   - Automatic fallback to realistic TIET Patiala mock data (both server-side and client-side in `src/api/mcpClient.ts`) when OAuth is not connected.
   - **Hard Safety Limit**: Checkout, order placement, payment, and cancellation tools are strictly blocked. Order confirmation is 100% simulated.
7. **Hostel Feed & OAuth UX**:
   - The TopBar `"Connect Swiggy"` button calls `/api/mcp/oauth/start?mode=json` to initiate OAuth 2.1 + PKCE, redirects to Swiggy's authorize URL, handles `?mcp_connected=1` / `?mcp_error=...` on return, and displays any real OAuth error in a dismissible banner.
   - Each Hostel Feed card computes estimated delivery savings (`Solo ₹X → ₹Y/student · Save ₹Z`) using the current squad size (or `memberIds.length + 1` if the current student hasn't joined yet), renders overlapping student-initial avatar circles, displays a Gate Drop slot (`order.expiresAt + 20m` rounded to 5 minutes), and shows a direct unlock hint under the progress bar (e.g., `"Add a ₹75 item to unlock"`).
8. **App-Level Demo Sign-In**:
   - Sign-in requires a name, a validated 10-digit phone number, and Hostel J or K. The browser uses `crypto.subtle` SHA-256 for the student ID; only the hash and student profile are persisted, never the raw phone number.
   - A returning hash retains its saved hostel and DineCash, with an explicit keep-name/update-name choice. A new hash creates a student with a room placeholder and zero DineCash.
   - The session stores only the student ID in localStorage. The top bar shows the logged-in student's name, initials, hostel, and DineCash with logout; student/hostel demo switchers are removed.
   - Demo reset reseeds squads/items and preserves non-seed students. Supabase startup seeds demo squads even when student rows already exist, keeping the feed populated.
   - No schema columns were added, so no SQL migration is required.

## Completed
- [x] Initialized local git repository, `.gitignore`, and `.env.example`
- [x] Scaffolded Vite + React + TypeScript + Tailwind CSS frontend (`#FF5200` Swiggy orange, mobile-first)
- [x] Built Node/Express + `@modelcontextprotocol/sdk` backend (`server/`) with OAuth 2.1 PKCE and mock fallback
- [x] Implemented `SquadStore` interface + `localSquadStore` (`localStorage` + `BroadcastChannel` live multi-tab sync)
- [x] Implemented `supabaseSquadStore` (`@supabase/supabase-js` + Realtime `postgres_changes` + automatic fallback to `localSquadStore`)
- [x] Built all 4 core screens (Hostel Feed, Shared Cart, Split & Pay, Confirmation & Tracking)
- [x] Enhanced Hostel Feed cards (delivery savings, member avatars, gate drop slot, unlock hint) and added Connect Swiggy OAuth button + error banner
- [x] Implemented and enforced item ownership rules in `SquadStore`, `localSquadStore`, and `SharedCartScreen`
- [x] Verified `npm run build` and `npx tsc --noEmit -p tsconfig.node.json` pass with 0 errors
- [x] Tested full two-tab flow + ownership rules in browser (`http://localhost:5173/`) with 0 console or network errors
- [x] Wrote `README.md` with run steps, env variables, Supabase swap guide, and 2-minute demo video script
- [x] Added app-level demo sign-in, hash-based student IDs, persistent sessions, and logout for Supabase and local stores
- [x] Documented two-profile live-sync, ownership, DineCash, and returning-phone verification

## Blockers
- None. Live Swiggy MCP OAuth requires interactive phone + OTP login, so local/demo runs default cleanly to mock mode as designed.
