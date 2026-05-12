import { NextResponse } from 'next/server';
import { getSession } from '@/lib/jwt';
import { db } from '@/lib/store-memory';
import { getGameInfo } from '@/lib/roblox-api';

// Helper to check if API is configured
function isApiConfigured(): boolean {
  const universeId = process.env.UNIVERSE_ID;
  return !!(universeId && universeId !== 'your_universe_id_here');
}

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Return mock analytics data for demo mode
    if (!isApiConfigured()) {
      return NextResponse.json({
        gameInfo: {
          name: 'My Awesome Roblox Game',
          description: 'A cool game with lots of features and adventures!',
          creatorName: 'GameCreator123',
          playing: Math.floor(Math.random() * 500) + 100,
          visits: Math.floor(Math.random() * 1000000) + 100000,
          favoritedCount: Math.floor(Math.random() * 50000) + 10000,
          upVotes: Math.floor(Math.random() * 15000) + 5000,
          downVotes: Math.floor(Math.random() * 1000) + 100,
          created: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
          updated: new Date().toISOString(),
        },
        stats: {
          activePlayers: Math.floor(Math.random() * 500) + 100,
          totalFavorites: Math.floor(Math.random() * 50000) + 10000,
          totalVotes: Math.floor(Math.random() * 15000) + 5000,
          totalDownvotes: Math.floor(Math.random() * 1000) + 100,
          visits: Math.floor(Math.random() * 1000000) + 100000,
        },
        dailyStats: generateDailyStats(),
        weeklyStats: generateWeeklyStats(),
      });
    }

    // Try to get real data from Roblox API
    const gameInfo = await getGameInfo();

    if (gameInfo) {
      return NextResponse.json({
        gameInfo,
        stats: {
          activePlayers: gameInfo.playing,
          totalFavorites: gameInfo.favoritedCount,
          totalVotes: gameInfo.upVotes,
          totalDownvotes: gameInfo.downVotes,
          visits: gameInfo.visits,
        },
        dailyStats: generateDailyStats(),
        weeklyStats: generateWeeklyStats(),
      });
    }

    // Fallback to mock data
    return NextResponse.json({
      gameInfo: {
        name: 'My Game',
        description: 'A Roblox game',
        creatorName: 'Developer',
        playing: 0,
        visits: 0,
        favoritedCount: 0,
        upVotes: 0,
        downVotes: 0,
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
      },
      stats: {
        activePlayers: 0,
        totalFavorites: 0,
        totalVotes: 0,
        totalDownvotes: 0,
        visits: 0,
      },
      dailyStats: [],
      weeklyStats: [],
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function generateDailyStats() {
  const stats = [];
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    stats.push({
      date: date.toISOString().split('T')[0],
      visits: Math.floor(Math.random() * 10000) + 1000,
      activePlayers: Math.floor(Math.random() * 500) + 50,
      newFavorites: Math.floor(Math.random() * 100) + 10,
    });
  }

  return stats;
}

function generateWeeklyStats() {
  const stats = [];
  const now = new Date();

  for (let i = 3; i >= 0; i--) {
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - i * 7);
    stats.push({
      week: `Week ${4 - i}`,
      startDate: weekStart.toISOString().split('T')[0],
      visits: Math.floor(Math.random() * 50000) + 10000,
      activePlayers: Math.floor(Math.random() * 1000) + 200,
      newFavorites: Math.floor(Math.random() * 500) + 50,
    });
  }

  return stats;
}
