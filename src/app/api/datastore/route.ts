import { NextResponse } from 'next/server';
import { getSession } from '@/lib/jwt';
import { listDataStores } from '@/lib/roblox-api';

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const hasApiKey =
      process.env.ROBLOX_API_KEY &&
      process.env.ROBLOX_API_KEY !== 'your_roblox_api_key_here';
    const hasUniverseId =
      process.env.UNIVERSE_ID &&
      process.env.UNIVERSE_ID !== 'your_universe_id_here';

    if (!hasApiKey || !hasUniverseId) {
      return NextResponse.json({
        dataStores: [
          { id: 'PlayerData', type: 'standard' },
          { id: 'GameSettings', type: 'standard' },
          { id: 'Inventory', type: 'standard' },
          { id: 'Settings', type: 'standard' },
          { id: 'BannedPlayers', type: 'standard' },
        ],
      });
    }

    const dataStores = await listDataStores();

    if (process.env.NODE_ENV === 'development') {
      console.log('[DEBUG] Datastores from API:', dataStores);
    }

    return NextResponse.json({ dataStores });
  } catch (error) {
    console.error('List datastores error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch datastores' },
      { status: 500 }
    );
  }
}