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

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const datastoreName = searchParams.get('name');
    const dsType = (searchParams.get('type') || 'standard') as 'standard' | 'ordered';
    const scope = searchParams.get('scope') || 'global';
    const orderBy = searchParams.get('orderBy') || 'value desc';

    if (!datastoreName) {
      return NextResponse.json({ error: 'Datastore name is required' }, { status: 400 });
    }

    if (!isApiConfigured()) {
      const mockKeys = [];
      if (dsType === 'ordered') {
        for (let i = 1; i <= 20; i++) {
          mockKeys.push({ id: `Player_${i}`, key: `Player_${i}`, scope, value: Math.floor(Math.random() * 10000) + 100 });
        }
        mockKeys.sort((a, b) => orderBy === 'value desc' ? b.value - a.value : a.value - b.value);
      } else {
        for (let i = 1; i <= 20; i++) {
          mockKeys.push({ id: `Player_${i}_Data`, key: `Player_${i}_Data`, scope });
        }
      }
      return NextResponse.json({ datastoreEntries: mockKeys, nextPageToken: null });
    }

    const apiKey = process.env.ROBLOX_API_KEY!;
    const universeId = process.env.UNIVERSE_ID!;
    const safeDs = encodeURIComponent(datastoreName);

    let entries: { id: string; key: string; scope: string; value?: number | string }[] = [];

    if (dsType === 'ordered') {
      const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/ordered-data-stores/${safeDs}/scopes/${scope}/entries?maxPageSize=100&orderBy=${encodeURIComponent(orderBy)}`;
      const res = await fetch(url, { headers: { 'x-api-key': apiKey } });

    if (process.env.NODE_ENV === 'development') {
      const clone = res.clone();
      const rawData = await clone.json();
      console.log('[DEBUG] Ordered keys status:', res.status);
      console.log('[DEBUG] Ordered keys fields:', Object.keys(rawData));
      console.log('[DEBUG] Ordered keys full:', JSON.stringify(rawData, null, 2));
    }
    if (res.ok) {
      const data = await res.json();
      // ✅ field name yang benar adalah 'orderedDataStoreEntries'
      const raw = data.orderedDataStoreEntries || data.entries || data.resources || [];
      entries = raw.map((e: Record<string, unknown>, index: number) => {
        return {
          id: String(e.id || ''),        // ✅ id langsung player ID, tidak perlu strip path
          key: String(e.id || ''),
          scope,
          value: Number(e.value ?? 0),
          rank: index + 1,
        };
      });
    }
    } else {
      const url = `https://apis.roblox.com/cloud/v2/universes/${universeId}/data-stores/${safeDs}/entries?maxPageSize=100`;
      const res = await fetch(url, { headers: { 'x-api-key': apiKey } });

      if (process.env.NODE_ENV === 'development') {
        const clone = res.clone();
        console.log('[DEBUG] Standard keys raw:', await clone.json());
      }

      if (res.ok) {
        const data = await res.json();
        const raw = data.dataStoreEntries || data.entries || data.resources || [];
        entries = raw.map((e: Record<string, unknown>) => {
          const rawId = String(e.id || e.key || '');
          const parts = rawId.split('/');
          const actualKey = parts.length > 1 ? parts.slice(1).join('/') : rawId;
          const actualScope = parts.length > 1 ? parts[0] : scope;
          return { id: actualKey, key: actualKey, scope: actualScope };
        });
      }
    }

    await db.auditLog.create({
      adminId: session.adminId,
      action: 'LIST_KEYS',
      resource: 'datastore',
      resourceId: datastoreName,
      details: `Type: ${dsType}, Scope: ${scope}`,
    });

    return NextResponse.json({ datastoreEntries: entries, nextPageToken: null });
  } catch (error) {
    console.error('List keys error:', error);
    return NextResponse.json({ error: 'Failed to list keys' }, { status: 500 });
  }
}