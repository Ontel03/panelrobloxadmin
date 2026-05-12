import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/jwt';
import { db } from '@/lib/store-memory';

function isApiConfigured(): boolean {
  const apiKey = process.env.ROBLOX_API_KEY;
  const universeId = process.env.UNIVERSE_ID;
  return !!(
    apiKey &&
    apiKey !== 'your_roblox_api_key_here' &&
    universeId &&
    universeId !== 'your_universe_id_here'
  );
}

function buildODSUrl(universeId: string, odsName: string, entryKey?: string): string {
  const safeName = encodeURIComponent(odsName);
  const base = `https://apis.roblox.com/cloud/v2/universes/${universeId}/ordered-data-stores/${safeName}/scopes/global/entries`;
  if (entryKey) return `${base}/${encodeURIComponent(entryKey)}`;
  return base;
}

// ✅ Resolve usernames dari Roblox Users API
async function resolveUsernames(playerIds: string[]): Promise<Record<string, string>> {
  const numericIds = playerIds.map(Number).filter(Boolean);
  if (numericIds.length === 0) return {};

  try {
    const res = await fetch('https://users.roblox.com/v1/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userIds: numericIds, excludeBannedUsers: false }),
    });

    if (!res.ok) return {};

    const data = await res.json();
    const map: Record<string, string> = {};
    for (const user of data.data || []) {
      map[String(user.id)] = user.name;
    }
    return map;
  } catch {
    return {};
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const datastoreName = searchParams.get('name');
    const scope = searchParams.get('scope') || 'global';
    const maxPageSize = parseInt(searchParams.get('maxPageSize') || '100');
    const orderByRaw = searchParams.get('orderBy') || 'desc';
    const orderBy = orderByRaw === 'asc' ? 'value' : 'value desc';

    if (!datastoreName) {
      return NextResponse.json({ error: 'Datastore name is required' }, { status: 400 });
    }

    if (!isApiConfigured()) {
      const mockLeaderboard = [];
      for (let i = 1; i <= 50; i++) {
        mockLeaderboard.push({
          id: `${Math.floor(Math.random() * 9000000000) + 1000000000}`,
          username: `Player_${i}`,
          value: Math.floor(Math.random() * 100000) + 100,
        });
      }
      mockLeaderboard.sort((a, b) =>
        orderBy === 'value desc' ? b.value - a.value : a.value - b.value
      );
      return NextResponse.json({
        orderedDataStoreEntries: mockLeaderboard.map((e, i) => ({ ...e, rank: i + 1, scope })),
        nextPageToken: null,
      });
    }

    const apiKey = process.env.ROBLOX_API_KEY!;
    const universeId = process.env.UNIVERSE_ID!;

    const url = buildODSUrl(universeId, datastoreName);
    const response = await fetch(`${url}?maxPageSize=${maxPageSize}&orderBy=${encodeURIComponent(orderBy)}`, {
      method: 'GET',
      headers: { 'x-api-key': apiKey },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Roblox API error:', errorText);
      return NextResponse.json({ orderedDataStoreEntries: [], nextPageToken: null });
    }

    const data = await response.json();
    const rawEntries = data.orderedDataStoreEntries || data.entries || [];

    // Extract player IDs
    const parsedEntries = rawEntries.map((entry: Record<string, unknown>) => {
      const rawId = String(entry.path || entry.id || '');
      const id = rawId.includes('/entries/')
        ? rawId.split('/entries/').pop() || rawId
        : rawId;
      return { id, value: Number(entry.value ?? 0) };
    });

    // ✅ Resolve semua username sekaligus
    const playerIds = parsedEntries.map((e: { id: string }) => e.id);
    const usernameMap = await resolveUsernames(playerIds);

    const rankedEntries = parsedEntries.map((entry: { id: string; value: number }, index: number) => ({
      id: entry.id,
      username: usernameMap[entry.id] || null,
      value: entry.value,
      rank: index + 1,
      scope,
    }));

    await db.auditLog.create({
      adminId: session.adminId,
      action: 'LIST_LEADERBOARD',
      resource: 'ordered-datastore',
      resourceId: datastoreName,
      details: `Scope: ${scope}, OrderBy: ${orderBy}`,
    });

    return NextResponse.json({
      orderedDataStoreEntries: rankedEntries,
      nextPageToken: data.nextPageToken || null,
    });
  } catch (error) {
    console.error('List leaderboard error:', error);
    return NextResponse.json({ error: 'Failed to list leaderboard' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const datastoreName = searchParams.get('name');
    const entryKey = searchParams.get('key');
    const scope = searchParams.get('scope') || 'global';

    if (!datastoreName || !entryKey) {
      return NextResponse.json({ error: 'Datastore name and key are required' }, { status: 400 });
    }

    if (!isApiConfigured()) return NextResponse.json({ success: true, message: 'Entry deleted (demo mode)' });

    const apiKey = process.env.ROBLOX_API_KEY!;
    const universeId = process.env.UNIVERSE_ID!;

    const response = await fetch(buildODSUrl(universeId, datastoreName, entryKey), {
      method: 'DELETE',
      headers: { 'x-api-key': apiKey },
    });

    await db.auditLog.create({
      adminId: session.adminId,
      action: 'DELETE_LEADERBOARD_ENTRY',
      resource: 'ordered-datastore',
      resourceId: `${datastoreName}/${entryKey}`,
      details: `Scope: ${scope}`,
    });

    return NextResponse.json({ success: response.ok });
  } catch (error) {
    console.error('Delete entry error:', error);
    return NextResponse.json({ error: 'Failed to delete entry' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { datastoreName, key, value, scope = 'global' } = body;

    if (!datastoreName || !key || value === undefined) {
      return NextResponse.json({ error: 'Datastore name, key, and value are required' }, { status: 400 });
    }

    if (!isApiConfigured()) return NextResponse.json({ success: true, message: 'Entry updated (demo mode)' });

    const apiKey = process.env.ROBLOX_API_KEY!;
    const universeId = process.env.UNIVERSE_ID!;

    const response = await fetch(buildODSUrl(universeId, datastoreName, key), {
      method: 'PATCH',
      headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: Number(value) }),
    });

    await db.auditLog.create({
      adminId: session.adminId,
      action: 'UPDATE_LEADERBOARD_ENTRY',
      resource: 'ordered-datastore',
      resourceId: `${datastoreName}/${key}`,
      details: `Scope: ${scope}, New Value: ${value}`,
    });

    return NextResponse.json({ success: response.ok });
  } catch (error) {
    console.error('Update entry error:', error);
    return NextResponse.json({ error: 'Failed to update entry' }, { status: 500 });
  }
}