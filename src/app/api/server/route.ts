import { NextRequest, NextResponse } from 'next/server';
import { listGameServers, sendServerCommand } from '@/lib/roblox-api';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serverType = (searchParams.get('type') || 'Public') as 'Public' | 'Friend' | 'VIP';
    const limit = parseInt(searchParams.get('limit') || '100');

    // Check if API is configured
    const placeId = process.env.PLACE_ID;
    const isConfigured = placeId && placeId !== 'your_place_id_here';

    if (!isConfigured) {
      // Return mock data for demo
      const mockServers = Array.from({ length: 5 }, (_, i) => ({
        id: `server-${i + 1}-${Date.now()}`,
        maxPlayers: 20,
        playing: Math.floor(Math.random() * 15) + 1,
        playerTokens: [],
        players: Array.from({ length: Math.floor(Math.random() * 15) + 1 }, (_, j) => ({
          id: String(1000000 + j),
          name: `Player${j + 1}`,
          displayName: `Player${j + 1}`,
        })),
        fps: Math.floor(Math.random() * 30) + 30,
        ping: Math.floor(Math.random() * 100) + 20,
      }));

      return NextResponse.json({
        servers: mockServers,
        totalServers: mockServers.length,
        totalPlayers: mockServers.reduce((sum, s) => sum + s.playing, 0),
        demo: true,
      });
    }

    const servers = await listGameServers(serverType, limit);

    return NextResponse.json({
      servers,
      totalServers: servers.length,
      totalPlayers: servers.reduce((sum, s) => sum + s.playing, 0),
    });
  } catch (error) {
    console.error('Error fetching servers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch servers' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { command, serverId, reason } = body;

    if (!command || !['shutdown', 'restart', 'kick_all'].includes(command)) {
      return NextResponse.json(
        { error: 'Invalid command. Use: shutdown, restart, or kick_all' },
        { status: 400 }
      );
    }

    // Check if API is configured
    const apiKey = process.env.ROBLOX_API_KEY;
    const universeId = process.env.UNIVERSE_ID;
    const isConfigured = apiKey && apiKey !== 'your_roblox_api_key_here' && universeId && universeId !== 'your_universe_id_here';

    if (!isConfigured) {
      // Simulate success for demo
      return NextResponse.json({
        success: true,
        message: `[Demo] Command '${command}' sent successfully${serverId ? ` to server ${serverId}` : ' to all servers'}${reason ? ` with reason: ${reason}` : ''}`,
        demo: true,
      });
    }

    const success = await sendServerCommand(command, serverId, reason);

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to send command' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Command '${command}' sent successfully${serverId ? ` to server ${serverId}` : ' to all servers'}`,
    });
  } catch (error) {
    console.error('Error sending command:', error);
    return NextResponse.json(
      { error: 'Failed to send command' },
      { status: 500 }
    );
  }
}
