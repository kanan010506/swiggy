import crypto from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {
  MOCK_ADDRESSES,
  MOCK_MENUS,
  MOCK_RESTAURANTS,
  type McpAddress,
  type McpMenuItem,
  type McpRestaurant,
} from './mockData.js';

const SWIGGY_MCP_URL = process.env.SWIGGY_MCP_URL || 'https://mcp.swiggy.com/food';
const SWIGGY_BASE_URL = new URL(SWIGGY_MCP_URL).origin;
const OAUTH_REDIRECT_URI =
  process.env.SWIGGY_OAUTH_REDIRECT_URI || 'http://localhost:3001/api/mcp/oauth/callback';

// HARD SAFETY LIMIT: Never allow checkout, order placement, payment, or cancellation tools.
const BLOCKED_TOOLS = new Set([
  'place_food_order',
  'checkout',
  'cancel_food_order',
  'pay_order',
  'create_order',
]);

interface TokenState {
  accessToken: string | null;
  expiresAt: number | null;
  lastError: string | null;
}

interface PkceSession {
  codeVerifier: string;
  tokenEndpoint: string;
  clientId?: string;
}

const tokenState: TokenState = {
  accessToken: process.env.SWIGGY_MCP_ACCESS_TOKEN || null,
  expiresAt: null,
  lastError: null,
};

const pendingPkce = new Map<string, PkceSession>();

function base64UrlEncode(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function getMcpStatus() {
  const hasToken = Boolean(
    tokenState.accessToken && (!tokenState.expiresAt || Date.now() < tokenState.expiresAt),
  );
  return {
    connected: hasToken,
    mode: hasToken ? ('live' as const) : ('mock' as const),
    mcpUrl: SWIGGY_MCP_URL,
    reason: hasToken
      ? 'Authenticated via Swiggy OAuth 2.1'
      : tokenState.lastError || 'OAuth not connected (using realistic TIET Patiala mock data)',
  };
}

export function disconnectMcp() {
  tokenState.accessToken = null;
  tokenState.expiresAt = null;
  tokenState.lastError = 'Disconnected by user';
}

export async function startOAuthFlow(): Promise<{ authorizeUrl: string }> {
  const discoveryRes = await fetch(`${SWIGGY_BASE_URL}/.well-known/oauth-authorization-server`, {
    signal: AbortSignal.timeout(5000),
  });
  if (!discoveryRes.ok) {
    throw new Error(`OAuth discovery failed (${discoveryRes.status})`);
  }
  const metadata = (await discoveryRes.json()) as {
    authorization_endpoint: string;
    token_endpoint: string;
    registration_endpoint?: string;
  };

  let clientId = process.env.SWIGGY_OAUTH_CLIENT_ID;
  if (!clientId && metadata.registration_endpoint) {
    const regRes = await fetch(metadata.registration_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'SquadCart Local Dev (TIET Patiala)',
        redirect_uris: [OAUTH_REDIRECT_URI],
        grant_types: ['authorization_code'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (regRes.ok) {
      const regData = (await regRes.json()) as { client_id: string };
      clientId = regData.client_id;
    }
  }

  const state = base64UrlEncode(crypto.randomBytes(16));
  const codeVerifier = base64UrlEncode(crypto.randomBytes(32));
  const codeChallenge = base64UrlEncode(
    crypto.createHash('sha256').update(codeVerifier).digest(),
  );

  pendingPkce.set(state, {
    codeVerifier,
    tokenEndpoint: metadata.token_endpoint,
    clientId,
  });

  const url = new URL(metadata.authorization_endpoint);
  if (clientId) url.searchParams.set('client_id', clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', OAUTH_REDIRECT_URI);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('state', state);

  return { authorizeUrl: url.toString() };
}

export async function handleOAuthCallback(code: string, state: string): Promise<void> {
  const session = pendingPkce.get(state);
  if (!session) {
    throw new Error('Invalid or expired OAuth state');
  }
  pendingPkce.delete(state);

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: OAUTH_REDIRECT_URI,
    code_verifier: session.codeVerifier,
  });
  if (session.clientId) {
    body.set('client_id', session.clientId);
  }

  const tokenRes = await fetch(session.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(6000),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    tokenState.lastError = `Token exchange failed (${tokenRes.status})`;
    throw new Error(`Token exchange failed: ${errText}`);
  }

  const data = (await tokenRes.json()) as { access_token: string; expires_in?: number };
  tokenState.accessToken = data.access_token;
  tokenState.expiresAt = data.expires_in ? Date.now() + data.expires_in * 1000 : null;
  tokenState.lastError = null;
}

function extractToolJson(result: unknown): unknown {
  const res = result as { content?: Array<{ type: string; text?: string }>; structuredContent?: unknown };
  if (res?.structuredContent) return res.structuredContent;
  const textBlock = res?.content?.find((c) => c.type === 'text' && c.text);
  if (!textBlock?.text) return null;
  try {
    return JSON.parse(textBlock.text);
  } catch {
    return { raw: textBlock.text };
  }
}

async function callSwiggyFoodTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<{ ok: true; data: unknown } | { ok: false; reason: string }> {
  if (BLOCKED_TOOLS.has(toolName)) {
    throw new Error(`Tool "${toolName}" is strictly blocked by SquadCart safety policy.`);
  }

  const status = getMcpStatus();
  if (!status.connected || !tokenState.accessToken) {
    return { ok: false, reason: status.reason };
  }

  const client = new Client({ name: 'squadcart-server', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(SWIGGY_MCP_URL), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${tokenState.accessToken}`,
      },
    },
  });

  try {
    await Promise.race([
      client.connect(transport),
      new Promise((_, reject) => setTimeout(() => reject(new Error('MCP connect timeout')), 5000)),
    ]);

    const result = await Promise.race([
      client.callTool({ name: toolName, arguments: args }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('MCP tool timeout')), 6000)),
    ]);

    return { ok: true, data: extractToolJson(result) };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown MCP error';
    tokenState.lastError = `MCP fallback: ${message}`;
    return { ok: false, reason: message };
  } finally {
    await client.close().catch(() => {});
  }
}

export async function fetchAddresses(): Promise<{
  source: 'live' | 'mock';
  reason?: string;
  addresses: McpAddress[];
  resolution: { defaultAddressId: string };
}> {
  const live = await callSwiggyFoodTool('get_addresses', {});
  if (live.ok && live.data && typeof live.data === 'object') {
    const payload = live.data as {
      addresses?: McpAddress[];
      resolution?: { defaultAddressId: string };
    };
    if (Array.isArray(payload.addresses) && payload.addresses.length > 0) {
      return {
        source: 'live',
        addresses: payload.addresses,
        resolution: payload.resolution ?? { defaultAddressId: payload.addresses[0].id },
      };
    }
  }
  return {
    source: 'mock',
    reason: live.ok ? 'Empty live addresses' : live.reason,
    ...MOCK_ADDRESSES,
  };
}

export async function fetchRestaurants(
  addressId: string,
  query = '',
): Promise<{
  source: 'live' | 'mock';
  reason?: string;
  restaurants: McpRestaurant[];
}> {
  const live = await callSwiggyFoodTool('search_restaurants', {
    addressId,
    query: query || 'snacks',
  });
  if (live.ok && live.data && typeof live.data === 'object') {
    const payload = live.data as { restaurants?: McpRestaurant[] };
    if (Array.isArray(payload.restaurants) && payload.restaurants.length > 0) {
      return {
        source: 'live',
        restaurants: payload.restaurants,
      };
    }
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? MOCK_RESTAURANTS.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.cuisines.some((c) => c.toLowerCase().includes(q)),
      )
    : MOCK_RESTAURANTS;

  return {
    source: 'mock',
    reason: live.ok ? 'Empty live restaurants' : live.reason,
    restaurants: filtered,
  };
}

export async function fetchRestaurantMenu(restaurantId: string): Promise<{
  source: 'live' | 'mock';
  reason?: string;
  restaurant: McpRestaurant | null;
  items: McpMenuItem[];
}> {
  const live = await callSwiggyFoodTool('get_restaurant_menu', { restaurantId });
  if (live.ok && live.data && typeof live.data === 'object') {
    const payload = live.data as { items?: McpMenuItem[]; menu?: McpMenuItem[] };
    const items = payload.items ?? payload.menu;
    if (Array.isArray(items) && items.length > 0) {
      return {
        source: 'live',
        restaurant: MOCK_RESTAURANTS.find((r) => r.id === restaurantId) ?? null,
        items,
      };
    }
  }

  return {
    source: 'mock',
    reason: live.ok ? 'Empty live menu' : live.reason,
    restaurant: MOCK_RESTAURANTS.find((r) => r.id === restaurantId) ?? null,
    items: MOCK_MENUS[restaurantId] ?? [],
  };
}

export async function previewCartWithMcp(
  restaurantId: string,
  items: Array<{ itemId: string; quantity: number }>,
): Promise<{
  source: 'live' | 'mock';
  reason?: string;
  cartTotal: number;
  itemCount: number;
}> {
  // Never calls checkout or place_food_order — only update_food_cart / get_food_cart if connected
  const live = await callSwiggyFoodTool('update_food_cart', {
    restaurantId,
    items,
  });
  if (live.ok && live.data && typeof live.data === 'object') {
    const cartRead = await callSwiggyFoodTool('get_food_cart', {});
    if (cartRead.ok && cartRead.data && typeof cartRead.data === 'object') {
      const payload = cartRead.data as { cartTotal?: number; itemCount?: number };
      if (typeof payload.cartTotal === 'number') {
        return {
          source: 'live',
          cartTotal: payload.cartTotal,
          itemCount: payload.itemCount ?? items.reduce((s, i) => s + i.quantity, 0),
        };
      }
    }
  }

  const menu = MOCK_MENUS[restaurantId] ?? [];
  const priceMap = new Map(menu.map((m) => [m.id, m.price]));
  const cartTotal = items.reduce((sum, i) => sum + (priceMap.get(i.itemId) ?? 0) * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    source: 'mock',
    reason: live.ok ? 'Cart read fallback' : live.reason,
    cartTotal,
    itemCount,
  };
}
