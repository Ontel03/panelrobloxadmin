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

function buildDataStoreUrl(universeId: string, dsName: string, entryKey?: string): string {
  const safeName = encodeURIComponent(dsName);
  const base = `https://apis.roblox.com/cloud/v2/universes/${universeId}/data-stores/${safeName}/entries`;
  if (entryKey) return `${base}/${encodeURIComponent(entryKey)}`;
  return base;
}

function buildODSUrl(universeId: string, odsName: string, entryKey?: string): string {
  const safeName = encodeURIComponent(odsName);
  const base = `https://apis.roblox.com/cloud/v2/universes/${universeId}/ordered-data-stores/${safeName}/scopes/global/entries`;
  if (entryKey) return `${base}/${encodeURIComponent(entryKey)}`;
  return base;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const datastoreName = searchParams.get('name');
    const entryKey = searchParams.get('key');
    const dsType = (searchParams.get('type') || 'standard') as 'standard' | 'ordered';
    const scope = searchParams.get('scope') || 'global';

    if (!datastoreName || !entryKey) {
      return NextResponse.json({ error: 'Datastore name and key are required' }, { status: 400 });
    }

    if (!isApiConfigured()) {
      if (dsType === 'ordered') return NextResponse.json({ value: Math.floor(Math.random() * 10000) });
      return NextResponse.json({
        value: JSON.stringify({ userId: 123456, username: 'Player_123', level: 25, coins: 1250 }, null, 2),
      });
    }

    const apiKey = process.env.ROBLOX_API_KEY!;
    const universeId = process.env.UNIVERSE_ID!;

    const url = dsType === 'ordered'
      ? buildODSUrl(universeId, datastoreName, entryKey)
      : `${buildDataStoreUrl(universeId, datastoreName, entryKey)}?scope=${scope}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'x-api-key': apiKey },
    });

    if (!response.ok) return NextResponse.json({ value: '' });

    const data = await response.json();

    await db.auditLog.create({
      adminId: session.adminId,
      action: 'GET_VALUE',
      resource: 'datastore',
      resourceId: `${datastoreName}/${entryKey}`,
      details: `Type: ${dsType}, Scope: ${scope}`,
    });

    let value: string;
    if (dsType === 'ordered') {
      value = String(data.value ?? 0);
    } else {
      const raw = data.value !== undefined ? data.value : data;
      value = typeof raw === 'object' && raw !== null
        ? JSON.stringify(raw, null, 2)
        : String(raw ?? '');
    }

    return NextResponse.json({ value });
  } catch (error) {
    console.error('Get value error:', error);
    return NextResponse.json({ error: 'Failed to get value' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { datastoreName, entryKey, value, type = 'standard', scope = 'global' } = body;

    if (!datastoreName || !entryKey || value === undefined) {
      return NextResponse.json({ error: 'Datastore name, key, and value are required' }, { status: 400 });
    }

    if (!isApiConfigured()) return NextResponse.json({ success: true, message: 'Value saved (demo mode)' });

    const apiKey = process.env.ROBLOX_API_KEY!;
    const universeId = process.env.UNIVERSE_ID!;

    if (type === 'ordered') {
      // ✅ Coba PATCH dulu (update existing entry)
      const patchRes = await fetch(buildODSUrl(universeId, datastoreName, entryKey), {
        method: 'PATCH',
        headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ entryId: String(entryKey), value: Number(value) }),
      });

      if (patchRes.ok) {
        await db.auditLog.create({
          adminId: session.adminId,
          action: 'UPDATE_VALUE',
          resource: 'datastore',
          resourceId: `${datastoreName}/${entryKey}`,
          details: `Type: ordered, Scope: global`,
        });
        return NextResponse.json({ success: true });
      }

      // ✅ Entry belum ada, create dengan POST
      const postRes = await fetch(`${buildODSUrl(universeId, datastoreName)}?id=${encodeURIComponent(entryKey)}`, {
        method: 'POST',
        headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: Number(value) }),
      });

      if (process.env.NODE_ENV === 'development') {
        console.log('[DEBUG] Create ODS entry status:', postRes.status);
        const clone = postRes.clone();
        console.log('[DEBUG] Create ODS entry response:', await clone.text());
      }

      await db.auditLog.create({
        adminId: session.adminId,
        action: 'CREATE_VALUE',
        resource: 'datastore',
        resourceId: `${datastoreName}/${entryKey}`,
        details: `Type: ordered, Scope: global`,
      });

      return NextResponse.json({ success: postRes.ok });
    }

    // Standard datastore
    const url = `${buildDataStoreUrl(universeId, datastoreName, entryKey)}?scope=${scope}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
      body: typeof value === 'string' ? value : JSON.stringify(value),
    });

    await db.auditLog.create({
      adminId: session.adminId,
      action: 'UPDATE_VALUE',
      resource: 'datastore',
      resourceId: `${datastoreName}/${entryKey}`,
      details: `Type: ${type}, Scope: ${scope}`,
    });

    return NextResponse.json({ success: response.ok });
  } catch (error) {
    console.error('Update value error:', error);
    return NextResponse.json({ error: 'Failed to update value' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const datastoreName = searchParams.get('name');
    const entryKey = searchParams.get('key');
    const dsType = (searchParams.get('type') || 'standard') as 'standard' | 'ordered';
    const scope = searchParams.get('scope') || 'global';

    if (!datastoreName || !entryKey) {
      return NextResponse.json({ error: 'Datastore name and key are required' }, { status: 400 });
    }

    if (!isApiConfigured()) return NextResponse.json({ success: true, message: 'Key deleted (demo mode)' });

    const apiKey = process.env.ROBLOX_API_KEY!;
    const universeId = process.env.UNIVERSE_ID!;

    const url = dsType === 'ordered'
      ? buildODSUrl(universeId, datastoreName, entryKey)
      : `${buildDataStoreUrl(universeId, datastoreName, entryKey)}?scope=${scope}`;

    const response = await fetch(url, {
      method: 'DELETE',
      headers: { 'x-api-key': apiKey },
    });

    await db.auditLog.create({
      adminId: session.adminId,
      action: 'DELETE_KEY',
      resource: 'datastore',
      resourceId: `${datastoreName}/${entryKey}`,
      details: `Type: ${dsType}, Scope: ${scope}`,
    });

    return NextResponse.json({ success: response.ok });
  } catch (error) {
    console.error('Delete key error:', error);
    return NextResponse.json({ error: 'Failed to delete key' }, { status: 500 });
  }
}