'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert';
import {
  Server,
  Users,
  Activity,
  RefreshCw,
  Power,
  RotateCcw,
  UserX,
  MoreVertical,
  Plus,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Zap,
} from 'lucide-react';

interface Player {
  id: string;
  name: string;
  displayName: string;
}

interface GameServer {
  id: string;
  maxPlayers: number;
  playing: number;
  players: Player[];
  fps: number;
  ping: number;
}

interface ServersData {
  servers: GameServer[];
  totalServers: number;
  totalPlayers: number;
  demo?: boolean;
}

export function ServersPage() {
  const [data, setData] = useState<ServersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [commandDialog, setCommandDialog] = useState<{
    open: boolean;
    command: 'shutdown' | 'restart' | 'kick_all' | null;
    serverId: string | null;
  }>({ open: false, command: null, serverId: null });
  const [reason, setReason] = useState('');

  const fetchServers = async (showRefreshLoader = false) => {
    if (showRefreshLoader) setRefreshing(true);
    setError(null);

    try {
      const res = await fetch('/api/servers');
      if (!res.ok) throw new Error('Failed to fetch servers');
      const result = await res.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchServers();
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => fetchServers(), 30000);
    return () => clearInterval(interval);
  }, []);

  const executeCommand = async () => {
    if (!commandDialog.command) return;

    const loadingKey = commandDialog.serverId || 'all';
    setActionLoading(loadingKey);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/servers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: commandDialog.command,
          serverId: commandDialog.serverId,
          reason: reason || undefined,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to execute command');
      }

      setSuccess(result.message);
      setCommandDialog({ open: false, command: null, serverId: null });
      setReason('');

      // Refresh servers after command
      setTimeout(() => fetchServers(true), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 md:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Server Manager</h1>
          <p className="text-muted-foreground">
            Monitor and manage your game servers
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => fetchServers(true)}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-500 bg-green-500/10">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          <AlertDescription className="text-green-500">{success}</AlertDescription>
        </Alert>
      )}

      {data?.demo && (
        <Alert>
          <Activity className="h-4 w-4" />
          <AlertDescription>
            Demo mode: Showing mock server data. Configure your Place ID in .env to see real servers.
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Servers</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.totalServers || 0}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Players</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.totalPlayers || 0}</div>
            <p className="text-xs text-muted-foreground">Across all servers</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Players/Server</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data?.totalServers && data.totalServers > 0
                ? Math.round(data.totalPlayers / data.totalServers)
                : 0}
            </div>
            <p className="text-xs text-muted-foreground">Average capacity</p>
          </CardContent>
        </Card>
      </div>

      {/* Global Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Global Server Actions</CardTitle>
          <CardDescription>
            Send commands to all servers simultaneously
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="destructive"
              onClick={() => setCommandDialog({ open: true, command: 'shutdown', serverId: null })}
              disabled={actionLoading === 'all'}
            >
              <Power className="h-4 w-4 mr-2" />
              Shutdown All Servers
            </Button>
            <Button
              variant="secondary"
              onClick={() => setCommandDialog({ open: true, command: 'restart', serverId: null })}
              disabled={actionLoading === 'all'}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Restart All Servers
            </Button>
            <Button
              variant="outline"
              onClick={() => setCommandDialog({ open: true, command: 'kick_all', serverId: null })}
              disabled={actionLoading === 'all'}
            >
              <UserX className="h-4 w-4 mr-2" />
              Kick All Players
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Servers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Active Servers</CardTitle>
          <CardDescription>
            List of all currently running game servers
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!data?.servers || data.servers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Server className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No active servers found</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Server ID</TableHead>
                    <TableHead>Players</TableHead>
                    <TableHead>FPS</TableHead>
                    <TableHead>Ping</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[70px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.servers.map((server) => (
                    <TableRow key={server.id}>
                      <TableCell className="font-mono text-xs">
                        {server.id.slice(0, 20)}...
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{server.playing}</span>
                          <span className="text-muted-foreground">/ {server.maxPlayers}</span>
                          <Badge variant="outline" className="ml-2">
                            {Math.round((server.playing / server.maxPlayers) * 100)}%
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Zap className="h-4 w-4 text-muted-foreground" />
                          <span className={server.fps >= 50 ? 'text-green-500' : server.fps >= 30 ? 'text-yellow-500' : 'text-red-500'}>
                            {server.fps.toFixed(1)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={server.ping <= 50 ? 'text-green-500' : server.ping <= 100 ? 'text-yellow-500' : 'text-red-500'}>
                          {server.ping}ms
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="default" className="bg-green-500">
                          Active
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => setCommandDialog({ open: true, command: 'shutdown', serverId: server.id })}
                            >
                              <Power className="h-4 w-4 mr-2" />
                              Shutdown
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setCommandDialog({ open: true, command: 'restart', serverId: server.id })}
                            >
                              <RotateCcw className="h-4 w-4 mr-2" />
                              Restart
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setCommandDialog({ open: true, command: 'kick_all', serverId: server.id })}
                            >
                              <UserX className="h-4 w-4 mr-2" />
                              Kick All Players
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Command Confirmation Dialog */}
      <Dialog open={commandDialog.open} onOpenChange={(open) => setCommandDialog(prev => ({ ...prev, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {commandDialog.command === 'shutdown' && (
                <>
                  <Power className="h-5 w-5 text-destructive" />
                  Confirm Shutdown
                </>
              )}
              {commandDialog.command === 'restart' && (
                <>
                  <RotateCcw className="h-5 w-5" />
                  Confirm Restart
                </>
              )}
              {commandDialog.command === 'kick_all' && (
                <>
                  <UserX className="h-5 w-5" />
                  Confirm Kick All
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {commandDialog.serverId
                ? `This will ${commandDialog.command?.replace('_', ' ')} the selected server.`
                : `This will ${commandDialog.command?.replace('_', ' ')} ALL servers.`}
              <br />
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason (optional)</Label>
              <Input
                id="reason"
                placeholder="Enter reason for this action..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCommandDialog({ open: false, command: null, serverId: null })}>
              Cancel
            </Button>
            <Button
              variant={commandDialog.command === 'shutdown' ? 'destructive' : 'default'}
              onClick={executeCommand}
              disabled={actionLoading !== null}
            >
              {actionLoading ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
