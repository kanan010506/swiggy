# SquadCart — Progress Log

## Project Context
- **Competition**: Swiggy Food for Thought 2.0
- **Team**: Foodies, TIET Patiala
- **Goal**: Live hostel group-order app solving the ₹200 minimum delivery hurdle for solo ₹60–100 student orders.

## Assumptions Made
1. **Hostels & Drop Points (TIET Patiala)**: Seeded 2 hostels — `Hostel J (Jaggi)` with drop point `Hostel J Main Gate` and `Hostel K (Kasturba)` with drop point `Hostel K Main Gate`.
2. **Demo Students**: Seeded 4 students (`Aarav Sharma`, `Diya Verma`, `Kabir Singh`, `Mehak Kaur`) assignable via a top-bar dropdown. Each student belongs to a default hostel, and switching students switches the active hostel feed automatically (with an option to view/switch hostels).
3. **Closer Bonus (DineCash)**: Whoever adds the item that pushes a squad order's subtotal from `< ₹200` to `>= ₹200` earns the **Closer Bonus** (+25 DineCash points), tracked per order and displayed with a badge in the cart, split screen, and confirmation screen.
4. **Swiggy MCP Integration**:
   - Backend uses `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) targeting `https://mcp.swiggy.com/food` with OAuth 2.1 + PKCE support (tokens kept server-side in memory / `.env` config).
   - Because OAuth requires interactive phone + OTP login, if no valid server-side token is present or any MCP call fails, the backend immediately falls back to realistic TIET Patiala campus restaurant/menu mock data matching the Swiggy MCP response shape, returning `source: "mock"` vs `"live"`.
   - **Hard Safety Limit**: `place_food_order` / checkout / cancel tools are NEVER registered or called. Order confirmation is 100% simulated.
5. **Real-time Sync**: Implemented via `localStorage` + `BroadcastChannel("squadcart_sync_v1")` behind a clean `SquadStore` TypeScript interface in `src/store/`, so swapping in Supabase Realtime later only requires replacing the store implementation.

## Log
- [x] Initialized git repository and `.gitignore`
- [ ] Scaffold Vite + React + TypeScript + Tailwind CSS frontend
- [ ] Build Node/Express + `@modelcontextprotocol/sdk` backend with Swiggy Food MCP & mock fallback
- [ ] Implement `SquadStore` interface (`localStorage` + `BroadcastChannel`) and seed data
- [ ] Build 4 core screens (Hostel Feed, Shared Cart, Split & Pay, Confirmation & Tracking)
- [ ] Test two-tab live sync and full flow in browser
- [ ] Complete `README.md` with Supabase swap guide and 2-minute demo video script
