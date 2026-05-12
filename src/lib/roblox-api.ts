// Roblox Open Cloud API Service

const ROBLOX_CLOUD_API = 'https://apis.roblox.com/cloud/v2';
const ROBLOX_GAMES_API = 'https://games.roblox.com/v1';
const ROBLOX_USERS_API = 'https://users.roblox.com/v1';
const ROBLOX_PRODUCTS_API = 'https://apis.roblox.com/developer-products/v2';
const ROBLOX_MESSAGING_API = 'https://apis.roblox.com/messaging-service/v1';

interface RobloxConfig {
  apiKey: string;
  universeId: string;
  placeId: string;
}

function getConfig(): RobloxConfig {
  return {
    apiKey: process.env.ROBLOX_API_KEY || '',
    universeId: process.env.UNIVERSE_ID || '',
    placeId: process.env.PLACE_ID || '',
  };
}

function getHeaders(apiKey: string): HeadersInit {
  return { 'x-api-key': apiKey };
}

class RobloxAPIError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code: string = 'UNKNOWN') {
    super(message);
    this.name = 'RobloxAPIError';
    this.status = status;
    this.code = code;
  }
}

// ==================== GAME INFO API ====================

export interface GameInfo {
  universeId: string;
  name: string;
  description: string;
  creatorName: string;
  creatorType: string;
  playing: number;
  visits: number;
  favoritedCount: number;
  upVotes: number;
  downVotes: number;
  created: string;
  updated: string;
  rootPlaceId: string;
}

export async function getGameInfo(): Promise<GameInfo | null> {
  const config = getConfig();
  if (!config.universeId) return null;

  try {
    const response = await fetch(`${ROBLOX_GAMES_API}/games?universeIds=${config.universeId}`);
    if (!response.ok) return null;

    const data = await response.json();
    const gameData = data.data?.[0];
    if (!gameData) return null;

    // ✅ Fetch votes dari endpoint terpisah
    let upVotes = 0;
    let downVotes = 0;
    try {
      const votesRes = await fetch(
        `${ROBLOX_GAMES_API}/games/votes?universeIds=${config.universeId}`
      );
      if (votesRes.ok) {
        const votesData = await votesRes.json();
        const votes = votesData.data?.[0];
        if (process.env.NODE_ENV === 'development') {
          console.log('[DEBUG] Votes data:', JSON.stringify(votes, null, 2));
        }
        upVotes = votes?.upVotes ?? 0;
        downVotes = votes?.downVotes ?? 0;
      }
    } catch {
      // Gagal fetch votes, lanjut dengan 0
    }

    return {
      universeId: config.universeId,
      name: gameData.name || 'Unknown Game',
      description: gameData.description || '',
      creatorName: gameData.creator?.name || 'Unknown',
      creatorType: gameData.creator?.type || 'User',
      playing: gameData.playing || 0,
      visits: gameData.visits || 0,
      favoritedCount: gameData.favoritedCount || 0,
      upVotes,
      downVotes,
      created: gameData.created || new Date().toISOString(),
      updated: gameData.updated || new Date().toISOString(),
      rootPlaceId: String(gameData.rootPlaceId || ''),
    };
  } catch (error) {
    console.error('Error fetching game info:', error);
    return null;
  }
}

export interface GameStats {
  activePlayers: number;
  totalFavorites: number;
  totalVotes: number;
  totalDownvotes: number;
  visits: number;
}

export async function getGameStats(): Promise<GameStats | null> {
  const gameInfo = await getGameInfo();
  if (!gameInfo) return null;
  return {
    activePlayers: gameInfo.playing,
    totalFavorites: gameInfo.favoritedCount,
    totalVotes: gameInfo.upVotes,
    totalDownvotes: gameInfo.downVotes,
    visits: gameInfo.visits,
  };
}

// ==================== SERVER MANAGEMENT API ====================

export interface GameServer {
  id: string;
  maxPlayers: number;
  playing: number;
  playerTokens: string[];
  players: { id: string; name: string; displayName: string }[];
  fps: number;
  ping: number;
}

export async function listGameServers(
  serverType: 'Public' | 'Friend' | 'VIP' = 'Public',
  limit: number = 100
): Promise<GameServer[]> {
  const config = getConfig();
  if (!config.placeId) {
    throw new RobloxAPIError('Place ID not configured', 500, 'NOT_CONFIGURED');
  }

  const url = `https://games.roblox.com/v1/games/${config.placeId}/servers/${serverType}?limit=${limit}`;
  
  // ✅ Tidak perlu API key, endpoint publik
  const response = await fetch(url, { method: 'GET' });

  if (!response.ok) return [];

  const data = await response.json();
  return (data.data || []).map((s: Record<string, unknown>) => ({
    id: String(s.id || ''),
    maxPlayers: Number(s.maxPlayers || 0),
    playing: Number(s.playing || 0),
    playerTokens: (s.playerTokens as string[]) || [],
    players: [],
    fps: Number(s.fps || 0),
    ping: Number(s.ping || 0),
  }));
}

export async function sendServerCommand(
  command: string,
  serverId?: string,
  reason?: string
): Promise<boolean> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  // restart — pakai restartServers endpoint
  if (command === 'restart') {
    const response = await fetch(
      `${ROBLOX_CLOUD_API}/universes/${config.universeId}:restartServers`,
      {
        method: 'POST',
        headers: { ...getHeaders(config.apiKey), 'Content-Type': 'application/json' },
        body: JSON.stringify({ closeAllVersions: true }),
      }
    );
    return response.ok;
  }

  // shutdown / kick_all — kirim via messaging service
  const topic = 'AdminCommand';
  const message = JSON.stringify({
    type: command,
    serverId: serverId || null,
    reason: reason || 'Admin command',
    timestamp: new Date().toISOString(),
  });

  const safeTopic = encodeURIComponent(topic);
  const response = await fetch(
    `${ROBLOX_MESSAGING_API}/universes/${config.universeId}/topics/${safeTopic}`,
    {
      method: 'POST',
      headers: { ...getHeaders(config.apiKey), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    }
  );

  return response.ok;
}

// ==================== USER RESOLUTION ====================

export async function resolveUsernames(userIds: string[]): Promise<Record<string, string>> {
  const cleanIds: number[] = [];
  for (const uid of userIds) {
    const num = parseInt(uid);
    if (!isNaN(num)) cleanIds.push(num);
  }
  if (cleanIds.length === 0) return {};

  try {
    const response = await fetch(`${ROBLOX_USERS_API}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userIds: cleanIds }),
    });
    if (!response.ok) return {};

    const data = await response.json();
    const result: Record<string, string> = {};
    for (const user of data.data || []) {
      result[String(user.id)] = user.name;
    }
    return result;
  } catch (error) {
    console.error('Error resolving usernames:', error);
    return {};
  }
}

export async function resolveUserIdFromUsername(username: string): Promise<{ id: string; name: string } | null> {
  try {
    const response = await fetch(`${ROBLOX_USERS_API}/usernames/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernames: [username] }),
    });
    if (!response.ok) return null;

    const data = await response.json();
    const user = data.data?.[0];
    if (!user) return null;
    return { id: String(user.id), name: user.name };
  } catch (error) {
    console.error('Error resolving user ID:', error);
    return null;
  }
}

// ==================== DATASTORE API ====================

export interface DataStoreInfo {
  id: string;
  type: 'standard' | 'ordered';
}

export interface DataStoreEntry {
  id: string;
  key?: string;
  scope?: string;
  value: string | number;
  createTime?: string;
}

export async function listDataStores(): Promise<DataStoreInfo[]> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const allStores: DataStoreInfo[] = [];

  // Standard DataStores
  try {
    const stdUrl = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/data-stores?maxPageSize=100`;
    const stdRes = await fetch(stdUrl, { method: 'GET', headers: getHeaders(config.apiKey) });

    if (stdRes.ok) {
      const data = await stdRes.json();
      for (const ds of data.dataStores || []) {
        allStores.push({ id: ds.id, type: 'standard' });
      }
    }
  } catch (error) {
    console.error('Error listing standard datastores:', error);
  }

// Ordered DataStores - baca dari env
  try {
    const odsNames = process.env.ORDERED_DATASTORE_NAMES?.split(',').map(s => s.trim()).filter(Boolean) || [];
    for (const name of odsNames) {
      allStores.push({ id: name, type: 'ordered' });
    }
  } catch (error) {
    console.error('Error loading ordered datastores from env:', error);
  }
  return allStores;
}

export async function listDataStoreEntries(
  datastoreName: string,
  type: 'standard' | 'ordered' = 'standard',
  scope: string = 'global',
  maxPageSize: number = 100,
  orderBy: string = 'value desc'
): Promise<DataStoreEntry[]> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const safeDs = encodeURIComponent(datastoreName);

  if (type === 'ordered') {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/ordered-data-stores/${safeDs}/scopes/${scope}/entries?maxPageSize=${maxPageSize}&orderBy=${encodeURIComponent(orderBy)}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(config.apiKey) });

    if (!response.ok) return [];

    const data = await response.json();
    const raw = data.orderedDataStoreEntries || data.entries || [];
    return raw.map((e: Record<string, unknown>, index: number) => ({
      id: String(e.id || ''),
      key: String(e.id || ''),
      scope,
      value: Number(e.value ?? 0),
      rank: index + 1,
    }));
  } else {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/data-stores/${safeDs}/entries?maxPageSize=${maxPageSize}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(config.apiKey) });

    if (!response.ok) return [];

    const data = await response.json();
    const entries = data.dataStoreEntries || [];

    return entries.map((e: { id?: string; key?: string; scope?: string }) => {
      const rawId = e.id || e.key || '';
      const parts = rawId.split('/');
      const actualKey = parts.length > 1 ? parts.slice(1).join('/') : rawId;
      const actualScope = parts.length > 1 ? parts[0] : scope;
      return { id: actualKey, key: actualKey, scope: actualScope, value: '' };
    });
  }
}

export async function getDataStoreValue(
  datastoreName: string,
  entryKey: string,
  type: 'standard' | 'ordered' = 'standard',
  scope: string = 'global'
): Promise<{ value: string }> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const safeDs = encodeURIComponent(datastoreName);
  const safeKey = encodeURIComponent(entryKey);

  if (type === 'ordered') {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/ordered-data-stores/${safeDs}/scopes/${scope}/entries/${safeKey}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(config.apiKey) });
    if (!response.ok) return { value: '' };

    const data = await response.json();
    return { value: String(data.value ?? 0) };
  } else {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/data-stores/${safeDs}/entries/${safeKey}?scope=${scope}`;
    const response = await fetch(url, { method: 'GET', headers: getHeaders(config.apiKey) });
    if (!response.ok) return { value: '' };

    const data = await response.json();

    // ✅ FIX: Roblox return object langsung, bukan { value: ... }
    const raw = data.value !== undefined ? data.value : data;
    const value = typeof raw === 'object' && raw !== null
      ? JSON.stringify(raw, null, 2)
      : String(raw ?? '');

    return { value };
  }
}

export async function setDataStoreValue(
  datastoreName: string,
  entryKey: string,
  value: string,
  type: 'standard' | 'ordered' = 'standard',
  scope: string = 'global'
): Promise<boolean> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const safeDs = encodeURIComponent(datastoreName);
  const safeKey = encodeURIComponent(entryKey);

  if (type === 'ordered') {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/ordered-data-stores/${safeDs}/scopes/${scope}/entries/${safeKey}`;
    const response = await fetch(url, {
      method: 'PATCH',
      headers: { ...getHeaders(config.apiKey), 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: parseInt(value) || 0 }),
    });
    return response.ok;
  } else {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/data-stores/${safeDs}/entries/${safeKey}?scope=${scope}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { ...getHeaders(config.apiKey), 'Content-Type': 'application/json' },
      body: value,
    });
    return response.ok;
  }
}

export async function deleteDataStoreEntry(
  datastoreName: string,
  entryKey: string,
  type: 'standard' | 'ordered' = 'standard',
  scope: string = 'global'
): Promise<boolean> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const safeDs = encodeURIComponent(datastoreName);
  const safeKey = encodeURIComponent(entryKey);

  if (type === 'ordered') {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/ordered-data-stores/${safeDs}/scopes/${scope}/entries/${safeKey}`;
    const response = await fetch(url, { method: 'DELETE', headers: getHeaders(config.apiKey) });
    return response.ok;
  } else {
    const url = `${ROBLOX_CLOUD_API}/universes/${config.universeId}/data-stores/${safeDs}/entries/${safeKey}?scope=${scope}`;
    const response = await fetch(url, { method: 'DELETE', headers: getHeaders(config.apiKey) });
    return response.ok;
  }
}

// ==================== DEVELOPER PRODUCTS API ====================

export interface DeveloperProduct {
  productId: string;
  name: string;
  description: string;
  priceInRobux: number;
  isForSale: boolean;
  iconImageAssetId?: string;
}

// ✅ FIX: harga ada di nested priceInformation.defaultPriceInRobux
function extractPrice(p: Record<string, unknown>): number {
  const priceInfo = p.priceInformation as Record<string, unknown> | undefined;
  if (priceInfo?.defaultPriceInRobux !== undefined) {
    const num = Number(priceInfo.defaultPriceInRobux);
    return isNaN(num) ? 0 : num;
  }
  const raw = p.PriceInRobux ?? p.priceInRobux ?? p.Price ?? p.price ?? null;
  if (raw === null) return 0;
  const num = Number(raw);
  return isNaN(num) ? 0 : num;
}

export async function listDeveloperProducts(): Promise<DeveloperProduct[]> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const url = `${ROBLOX_PRODUCTS_API}/universes/${config.universeId}/developer-products/creator`;
  const response = await fetch(url, { method: 'GET', headers: getHeaders(config.apiKey) });
  if (!response.ok) return [];

  const data = await response.json();

  if (process.env.NODE_ENV === 'development' && data.developerProducts?.[0]) {
    console.log('[DEBUG] Raw product sample:', data.developerProducts[0]);
  }

  return (data.developerProducts || []).map((p: Record<string, unknown>) => ({
    productId: String(p.ProductId ?? p.productId ?? ''),
    name: String(p.Name ?? p.name ?? ''),
    description: String(p.Description ?? p.description ?? ''),
    priceInRobux: extractPrice(p),
    isForSale: Boolean(p.IsForSale ?? p.isForSale ?? true),
    iconImageAssetId: p.iconImageAssetId ? String(p.iconImageAssetId) : '',
  }));
}

export async function createDeveloperProduct(
  name: string,
  priceInRobux: number,
  description: string = '',
  isForSale: boolean = true
): Promise<DeveloperProduct | null> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const url = `${ROBLOX_PRODUCTS_API}/universes/${config.universeId}/developer-products`;
  const formData = new FormData();
  formData.append('name', name);
  formData.append('price', String(priceInRobux));
  formData.append('description', description);
  formData.append('isForSale', String(isForSale));

  const response = await fetch(url, {
    method: 'POST',
    headers: getHeaders(config.apiKey),
    body: formData,
  });

  if (!response.ok) {
    console.error('[createDeveloperProduct] API error:', response.status, await response.text());
    return null;
  }

  const data = await response.json();
  return {
    productId: String(data.ProductId ?? data.productId ?? ''),
    name, description, priceInRobux, isForSale,
  };
}

export async function updateDeveloperProduct(
  productId: string,
  name?: string,
  priceInRobux?: number,
  description?: string,
  isForSale?: boolean
): Promise<boolean> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const url = `${ROBLOX_PRODUCTS_API}/universes/${config.universeId}/developer-products/${productId}`;
  const formData = new FormData();
  if (name) formData.append('name', name);
  if (priceInRobux !== undefined) formData.append('price', String(priceInRobux));
  if (description !== undefined) formData.append('description', description);
  if (isForSale !== undefined) formData.append('isForSale', String(isForSale));

  const response = await fetch(url, {
    method: 'PATCH',
    headers: getHeaders(config.apiKey),
    body: formData,
  });

  if (!response.ok) {
    console.error('[updateDeveloperProduct] API error:', response.status, await response.text());
  }

  return response.ok;
}

export async function deleteDeveloperProduct(productId: string): Promise<boolean> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const url = `${ROBLOX_PRODUCTS_API}/universes/${config.universeId}/developer-products/${productId}`;
  const response = await fetch(url, { method: 'DELETE', headers: getHeaders(config.apiKey) });
  return response.ok;
}

// ==================== MESSAGING / BROADCAST ====================

export async function sendBroadcast(topic: string, message: string): Promise<boolean> {
  const config = getConfig();
  if (!config.apiKey || !config.universeId) {
    throw new RobloxAPIError('Roblox API not configured', 500, 'NOT_CONFIGURED');
  }

  const safeTopic = encodeURIComponent(topic);
  const url = `${ROBLOX_MESSAGING_API}/universes/${config.universeId}/topics/${safeTopic}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { ...getHeaders(config.apiKey), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: JSON.stringify({
        type: 'admin_broadcast',
        message,
        timestamp: new Date().toISOString(),
      }),
    }),
  });

  return response.ok;
}

// ==================== MOCK DATA ====================

export function getMockGameStats(): GameStats {
  return {
    activePlayers: Math.floor(Math.random() * 500) + 100,
    totalFavorites: Math.floor(Math.random() * 50000) + 10000,
    totalVotes: Math.floor(Math.random() * 15000) + 5000,
    totalDownvotes: Math.floor(Math.random() * 1000) + 100,
    visits: Math.floor(Math.random() * 1000000) + 100000,
  };
}

export function getMockPlayerActivity(): { date: string; players: number }[] {
  const data: { date: string; players: number }[] = [];
  const now = new Date();
  for (let i = 30; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toISOString().split('T')[0],
      players: Math.floor(Math.random() * 500) + 50,
    });
  }
  return data;
}

export function getMockVoteStats(): { name: string; value: number }[] {
  return [
    { name: 'Likes', value: Math.floor(Math.random() * 10000) + 5000 },
    { name: 'Dislikes', value: Math.floor(Math.random() * 500) + 100 },
  ];
}

export { RobloxAPIError };