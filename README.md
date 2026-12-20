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
| `VITE_SUPABASE_URL` | *(optional)* | Supabase project URL (falls back to `localSquadStore` if missing) |
| `VITE_SUPABASE_ANON_KEY` | *(optional)* | Supabase anon/public key (falls back to `localSquadStore` if missing) |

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

## How to Enable Supabase Realtime
All persistence and live sync lives behind the `SquadStore` interface in [`src/store/SquadStore.ts`](src/store/SquadStore.ts). [`src/store/supabaseSquadStore.ts`](src/store/supabaseSquadStore.ts) is already wired up in [`src/store/index.ts`](src/store/index.ts):
- If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env`, SquadCart automatically uses `supabaseSquadStore` with Supabase Realtime (`postgres_changes` on `squads`, `items`, and `students`).
- If either variable is missing, SquadCart automatically falls back to `localSquadStore` (`localStorage` + `BroadcastChannel`), so the demo never breaks.

### Supabase SQL Schema
Run this SQL in your Supabase **SQL Editor** to create the `students`, `squads`, and `items` tables and enable Realtime:

```sql
create table if not exists public.students (
  id text primary key,
  name text not null,
  hostel_id text not null,
  room text not null,
  avatar_initials text not null,
  dine_cash integer not null default 0
);

create table if not exists public.squads (
  id text primary key,
  hostel_id text not null,
  drop_point text not null,
  restaurant_id text not null,
  restaurant_name text not null,
  restaurant_cuisine text not null,
  delivery_fee integer not null,
  min_order_amount integer not null default 200,
  creator_student_id text not null,
  creator_name text not null,
  member_ids jsonb not null default '[]'::jsonb,
  closer_student_id text,
  closer_student_name text,
  closer_bonus_points integer not null default 25,
  status text not null default 'open',
  expires_at bigint not null,
  created_at bigint not null,
  placed_at bigint,
  collection_codes jsonb
);

create table if not exists public.items (
  id text primary key,
  squad_id text not null references public.squads(id) on delete cascade,
  item_id text not null,
  name text not null,
  price integer not null,
  quantity integer not null,
  is_veg boolean not null default true,
  added_by text not null,
  added_by_name text not null,
  added_at bigint not null
);

-- Enable Supabase Realtime on squads, items, and students
alter publication supabase_realtime add table public.squads, public.items, public.students;

-- Demo RLS policies (SquadCart uses mock student-dropdown auth)
alter table public.students enable row level security;
alter table public.squads enable row level security;
alter table public.items enable row level security;

create policy "Demo full access on students" on public.students for all using (true) with check (true);
create policy "Demo full access on squads" on public.squads for all using (true) with check (true);
create policy "Demo full access on items" on public.items for all using (true) with check (true);
```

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
