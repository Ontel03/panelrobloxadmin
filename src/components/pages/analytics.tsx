'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users,
  Heart,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Calendar,
  Activity,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';

interface GameInfo {
  name: string;
  description: string;
  creatorName: string;
  created: string;
  updated: string;
}

interface Stats {
  activePlayers: number;
  totalFavorites: number;
  totalVotes: number;
  totalDownvotes: number;
  visits: number;
}

interface AnalyticsData {
  gameInfo: GameInfo;
  stats: Stats;
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  trendUp,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  description?: string;
  trend?: string;
  trendUp?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
        {trend && (
          <div className="flex items-center gap-1 mt-2">
            {trendUp ? (
              <TrendingUp className="h-3 w-3 text-green-500" />
            ) : (
              <TrendingDown className="h-3 w-3 text-red-500" />
            )}
            <span className={`text-xs ${trendUp ? 'text-green-500' : 'text-red-500'}`}>
              {trend}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/analytics');
        if (!res.ok) throw new Error('Failed to fetch data');
        const result = await res.json();
        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalVotes = (data?.stats.totalVotes || 0) + (data?.stats.totalDownvotes || 0);
  const likePercentage = totalVotes > 0
    ? ((data?.stats.totalVotes || 0) / totalVotes * 100).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Game Analytics</h1>
          <p className="text-muted-foreground">Live statistics from your Roblox game</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Activity className="h-3 w-3" />
            Live Data
          </Badge>
          <Badge variant="secondary" className="gap-1">
            <Calendar className="h-3 w-3" />
            Real-time
          </Badge>
        </div>
      </div>

      {/* Game Info Card */}
      {data?.gameInfo && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle>{data.gameInfo.name}</CardTitle>
                <CardDescription>by {data.gameInfo.creatorName}</CardDescription>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Badge variant="outline">
                  Created: {new Date(data.gameInfo.created).toLocaleDateString()}
                </Badge>
                <Badge variant="outline">
                  Updated: {new Date(data.gameInfo.updated).toLocaleDateString()}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground line-clamp-3">
              {data.gameInfo.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Players"
          value={data?.stats.activePlayers || 0}
          icon={Users}
          description="Currently playing"
        />
        <StatCard
          title="Total Favorites"
          value={data?.stats.totalFavorites || 0}
          icon={Heart}
          description="Players who favorited"
        />
        <StatCard
          title="Total Visits"
          value={data?.stats.visits || 0}
          icon={Eye}
          description="All time visits"
        />
        <StatCard
          title="Like Rate"
          value={parseFloat(likePercentage)}
          icon={ThumbsUp}
          description={`${data?.stats.totalVotes?.toLocaleString() || 0} likes, ${data?.stats.totalDownvotes?.toLocaleString() || 0} dislikes`}
        />
      </div>

      {/* Votes & Engagement */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Votes Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Votes Breakdown</CardTitle>
            <CardDescription>Likes vs Dislikes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-5 w-5 text-green-500" />
                <span>Likes</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold">{data?.stats.totalVotes?.toLocaleString()}</span>
                <Badge variant="secondary">{likePercentage}%</Badge>
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all"
                style={{ width: `${likePercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ThumbsDown className="h-5 w-5 text-red-500" />
                <span>Dislikes</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold">{data?.stats.totalDownvotes?.toLocaleString()}</span>
                <Badge variant="secondary">{(100 - parseFloat(likePercentage)).toFixed(1)}%</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Engagement Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Engagement Summary</CardTitle>
            <CardDescription>Key engagement metrics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Total Visits</span>
              <span className="font-bold">{data?.stats.visits?.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Favorites</span>
              <span className="font-bold">{data?.stats.totalFavorites?.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Favorite Rate</span>
              <span className="font-bold">
                {data?.stats.visits
                  ? ((data.stats.totalFavorites / data.stats.visits) * 100).toFixed(2)
                  : 0}%
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Total Votes</span>
              <span className="font-bold">{totalVotes.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-muted-foreground">Active Players</span>
              <span className="font-bold">{data?.stats.activePlayers?.toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}