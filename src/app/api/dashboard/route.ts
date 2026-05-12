import { NextResponse } from 'next/server';
import { getSession } from '@/lib/jwt';
import { db } from '@/lib/store-memory';
import {
  getGameStats,
  getMockGameStats,
  getMockPlayerActivity,
} from '@/lib/roblox-api';

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ✅ Get real stats
    let stats = await getGameStats();
    if (!stats) {
      stats = getMockGameStats();
    }

    const playerActivity = getMockPlayerActivity();

    // ✅ voteStats dari data real bukan mock
    const voteStats = [
      { name: 'Likes', value: stats.totalVotes },
      { name: 'Dislikes', value: stats.totalDownvotes },
    ];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingStats = await db.gameStatsHistory.findFirst({
      where: {
        universeId: process.env.UNIVERSE_ID || 'default',
        recordedAt: { gte: today },
      },
    });

    if (!existingStats) {
      await db.gameStatsHistory.create({
        universeId: process.env.UNIVERSE_ID || 'default',
        activePlayers: stats.activePlayers,
        totalFavorites: stats.totalFavorites,
        totalVotes: stats.totalVotes,
        totalDownvotes: stats.totalDownvotes,
        visits: stats.visits,
        recordedAt: new Date(),
      });
    }

    const history = await db.gameStatsHistory.findMany({
      where: {
        universeId: process.env.UNIVERSE_ID || 'default',
      },
      orderBy: { recordedAt: 'desc' },
      take: 30,
    });

    return NextResponse.json({
      stats,
      playerActivity: history.length > 0
        ? history.reverse().map(h => ({
            date: h.recordedAt.toISOString().split('T')[0],
            players: h.activePlayers,
          }))
        : playerActivity,
      voteStats,
      history: history.reverse(),
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}