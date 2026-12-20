import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {
  disconnectMcp,
  fetchAddresses,
  fetchRestaurantMenu,
  fetchRestaurants,
  getMcpStatus,
  handleOAuthCallback,
  previewCartWithMcp,
  startOAuthFlow,
} from './swiggyMcp.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ...getMcpStatus() });
});

app.get('/api/mcp/status', (_req, res) => {
  res.json(getMcpStatus());
});

app.get('/api/mcp/oauth/start', async (req, res) => {
  const wantsJson =
    req.query.mode === 'json' ||
    req.headers.accept?.includes('application/json');
  try {
    const { authorizeUrl } = await startOAuthFlow();
    if (wantsJson) {
      res.json({ authorizeUrl });
      return;
    }
    res.redirect(authorizeUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'OAuth start failed';
    res.status(502).json({
      error: message,
      fallback: 'mock',
      hint: 'Swiggy MCP OAuth could not be reached. SquadCart continues in mock mode.',
    });
  }
});

app.get('/api/mcp/oauth/callback', async (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  if (!code || !state) {
    res.redirect(`${FRONTEND_URL}/?mcp_error=missing_code`);
    return;
  }
  try {
    await handleOAuthCallback(code, state);
    res.redirect(`${FRONTEND_URL}/?mcp_connected=1`);
  } catch (err) {
    const msg = encodeURIComponent(err instanceof Error ? err.message : 'oauth_failed');
    res.redirect(`${FRONTEND_URL}/?mcp_error=${msg}`);
  }
});

app.post('/api/mcp/disconnect', (_req, res) => {
  disconnectMcp();
  res.json(getMcpStatus());
});

app.get('/api/addresses', async (_req, res) => {
  const result = await fetchAddresses();
  res.json(result);
});

app.get('/api/restaurants', async (req, res) => {
  const addressId = typeof req.query.addressId === 'string' ? req.query.addressId : 'addr_hostel_j';
  const query = typeof req.query.query === 'string' ? req.query.query : '';
  const result = await fetchRestaurants(addressId, query);
  res.json(result);
});

app.get('/api/restaurants/:id/menu', async (req, res) => {
  const result = await fetchRestaurantMenu(req.params.id);
  res.json(result);
});

app.post('/api/cart/sync', async (req, res) => {
  const { restaurantId, items } = req.body as {
    restaurantId?: string;
    items?: Array<{ itemId: string; quantity: number }>;
  };
  if (!restaurantId || !Array.isArray(items)) {
    res.status(400).json({ error: 'restaurantId and items[] are required' });
    return;
  }
  const result = await previewCartWithMcp(restaurantId, items);
  res.json(result);
});

app.listen(PORT, () => {
  console.log(`[SquadCart API] listening on http://localhost:${PORT}`);
  console.log(`[SquadCart API] MCP mode: ${getMcpStatus().mode}`);
});
