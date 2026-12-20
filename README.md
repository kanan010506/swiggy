# SquadCart — Live Hostel Group Ordering

**Swiggy Food for Thought 2.0** · **Team Foodies, TIET Patiala**

Campus outlets often require a **₹200 minimum** for hostel delivery, while solo student orders are typically **₹60–100**. Instead of asking *"anyone want to order?"* in noisy WhatsApp groups and getting no reply, **SquadCart** lets hostel mates see live open group orders, join with one tap, unlock the ₹200 minimum together, auto-split the bill and delivery fee, and pick up everything at one hostel gate drop point.

---

## Features Implemented
- **Hostel Feed**: Live open squad orders for your hostel (`Hostel J` / `Hostel K`), progress bars toward the ₹200 minimum, item/student counts, countdown timer, and **"Start a Squad Order"** restaurant picker.
- **Shared Cart + Item Ownership**:
  - Live sync across browser tabs via `BroadcastChannel` + `localStorage`.
  - Smart minimum nudge (e.g., *"₹75 away — add Double Cheese Maggi (₹75)?"* with one-tap add).
  - **Closer Bonus**: +25 DineCash awarded to the student whose item pushes the cart over ₹200.
  - **Item Ownership Rules**: Each cart item stores `addedBy`. Only the student who added an item can edit its quantity (`+/-`) or remove it directly; other students see it read-only with a lock icon and `"Added by <name>"` tooltip. Duplicate menu items added by different students stay on separate lines. The squad host can remove any item after an inline confirmation step. Enforced in both UI and `SquadStore`.
- **Auto-Split & Pay**: Per-person itemized breakdown, equal delivery fee split, and simulated confirmation (never places a real order).
- **Confirmation & Gate Tracking**: Single hostel-gate drop point, 4-stage delivery timeline, and a unique 4-digit Gate Collection PIN per student.
- **Swiggy MCP Backend (`server/`)**: Node/Express server using `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) for `https://mcp.swiggy.com/food` with OAuth 2.1 + PKCE and automatic fallback to realistic TIET Patiala mock data (`Live MCP` vs `Mock` badge).

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env
```

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Express API port |
| `FRONTEND_URL` | `http://localhost:5173` | Vite dev server URL (CORS & OAuth redirect) |
| `SWIGGY_MCP_URL` | `https://mcp.swiggy.com/food` | Swiggy Food MCP Streamable HTTP endpoint |
| `SWIGGY_OAUTH_REDIRECT_URI` | `http://localhost:3001/api/mcp/oauth/callback` | OAuth 2.1 PKCE callback URL |
| `SWIGGY_MCP_ACCESS_TOKEN` | *(optional)* | Pre-obtained Bearer token for headless MCP testing |

### 3. Run locally (Frontend + Backend)
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001`

### 4. Production build
```bash
npm run build
```

---

## How to Switch to Supabase Later
All persistence and live sync lives behind the `SquadStore` interface in [`src/store/SquadStore.ts`](src/store/SquadStore.ts):
1. Create a new `src/store/supabaseSquadStore.ts` implementing `SquadStore` (`getHostels`, `getStudents`, `getOrders`, `createOrder`, `joinOrder`, `addItem`, `updateItem`, `removeItem`, `confirmOrder`, `advanceOrderStatus`, `subscribe`).
2. Keep the `updateItem` (owner-only) and `removeItem` (owner or host) checks inside your Supabase store/RLS policies so ownership rules cannot be bypassed.
3. Replace `BroadcastChannel` in `subscribe()` with Supabase Realtime (`supabase.channel(...).on('postgres_changes', ...)`).
4. Swap the single export in [`src/store/index.ts`](src/store/index.ts):
   ```ts
   export const squadStore: SquadStore = supabaseSquadStore;
   ```
No UI components need to change.

---

## 2-Minute Demo Video Script

**[0:00 – 0:20] The Problem**
> "At TIET Patiala, late-night cravings hit hard—but most outlets on Swiggy have a ₹200 minimum for hostel delivery, while a solo student only wants a ₹75 Maggi or ₹30 chai. Asking 'anyone ordering?' in a 200-person WhatsApp group rarely works, so orders die. Meet **SquadCart**."

**[0:20 – 0:45] Screen 1 — Hostel Feed (Tab 1: Aarav, Hostel J)**
> "Here's Aarav in Hostel J. He opens SquadCart and immediately sees live open squad orders for Hostel J Main Gate—like Chai Sutta Bar at ₹125 out of ₹200, just ₹75 away, with a +25 DineCash Closer Bonus up for grabs."

**[0:45 – 1:20] Screen 2 — Two-Tab Live Sync & Item Ownership (Tab 2: Kabir)**
> "Now let's open a second tab as Kabir in the same hostel. Kabir joins Chai Sutta Bar. Notice he sees Aarav's sandwich and Diya's chai as **locked**—he can't edit someone else's food. Kabir adds his own Chai (kept on his own line) and taps the smart nudge to add Double Cheese Maggi. Instantly, both tabs sync live: ₹230/₹200 unlocked, and Kabir earns the Closer Bonus! Meanwhile, as host, Aarav can remove an item with a quick confirmation step."

**[1:20 – 1:40] Screen 3 — Auto-Split & Pay**
> "One tap to **Split & Pay**: SquadCart splits the ₹24 delivery fee equally—just ₹8 per student instead of ₹24—and shows each person's exact total."

**[1:40 – 2:00] Screen 4 — One Drop & Gate PINs**
> "Confirming simulates the group order safely. Everyone gets a single drop point—Hostel J Main Gate—a live delivery timeline, and their own 4-digit collection PIN so pickup at the gate is effortless. Built on Swiggy MCP with OAuth 2.1 + PKCE and instant mock fallback. That's SquadCart!"
