import { MOCK_MENUS, MOCK_RESTAURANTS } from '../../server/mockData';

export interface McpStatus {
  connected: boolean;
  mode: 'live' | 'mock';
  mcpUrl?: string;
  reason: string;
}

export interface RestaurantDto {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;
  deliveryTimeMins: number;
  deliveryFee: number;
  minOrderAmount: number;
  availabilityStatus: 'OPEN' | 'CLOSED';
  distanceKm: string;
  promoTag?: string;
}

export interface MenuItemDto {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  isVeg: boolean;
  isPopular?: boolean;
}

export async function getMcpStatus(): Promise<McpStatus> {
  try {
    const res = await fetch('/api/mcp/status');
    if (!res.ok) throw new Error('Status fetch failed');
    return (await res.json()) as McpStatus;
  } catch {
    return {
      connected: false,
      mode: 'mock',
      reason: 'API offline — using local mock fallback',
    };
  }
}

export async function disconnectMcp(): Promise<McpStatus> {
  const res = await fetch('/api/mcp/disconnect', { method: 'POST' });
  return (await res.json()) as McpStatus;
}

export async function startSwiggyOAuth(): Promise<
  { ok: true; authorizeUrl: string } | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/mcp/oauth/start?mode=json', {
      headers: { Accept: 'application/json' },
    });
    const data = (await res.json()) as { authorizeUrl?: string; error?: string };
    if (!res.ok || !data.authorizeUrl) {
      return {
        ok: false,
        error: data.error || `OAuth start failed (HTTP ${res.status})`,
      };
    }
    return { ok: true, authorizeUrl: data.authorizeUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to reach SquadCart API for OAuth',
    };
  }
}

export async function fetchRestaurants(
  addressId: string,
  query = '',
): Promise<{ source: 'live' | 'mock'; restaurants: RestaurantDto[] }> {
  try {
    const params = new URLSearchParams({ addressId, query });
    const res = await fetch(`/api/restaurants?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load restaurants');
    return (await res.json()) as { source: 'live' | 'mock'; restaurants: RestaurantDto[] };
  } catch {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? MOCK_RESTAURANTS.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.cuisines.some((c) => c.toLowerCase().includes(q)),
        )
      : MOCK_RESTAURANTS;
    return { source: 'mock', restaurants: filtered };
  }
}

export async function fetchRestaurantMenu(
  restaurantId: string,
): Promise<{ source: 'live' | 'mock'; restaurant: RestaurantDto | null; items: MenuItemDto[] }> {
  try {
    const res = await fetch(`/api/restaurants/${encodeURIComponent(restaurantId)}/menu`);
    if (!res.ok) throw new Error('Failed to load menu');
    return (await res.json()) as {
      source: 'live' | 'mock';
      restaurant: RestaurantDto | null;
      items: MenuItemDto[];
    };
  } catch {
    return {
      source: 'mock',
      restaurant: MOCK_RESTAURANTS.find((r) => r.id === restaurantId) ?? null,
      items: MOCK_MENUS[restaurantId] ?? [],
    };
  }
}

export async function syncCartPreview(
  restaurantId: string,
  items: Array<{ itemId: string; quantity: number }>,
): Promise<{ source: 'live' | 'mock'; cartTotal: number; itemCount: number }> {
  try {
    const res = await fetch('/api/cart/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restaurantId, items }),
    });
    if (!res.ok) throw new Error('Cart sync failed');
    return (await res.json()) as { source: 'live' | 'mock'; cartTotal: number; itemCount: number };
  } catch {
    return { source: 'mock', cartTotal: 0, itemCount: 0 };
  }
}
