'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Trophy,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Medal,
  Crown,
  Award,
  SortAsc,
  SortDesc,
  Search,
  Loader2,
  Plus,
  Edit,
  User,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface LeaderboardEntry {
  id: string;
  username?: string | null;
  key: string;
  scope: string;
  value: number;
  createTime?: string;
  rank?: number;
}

interface DataStoreInfo {
  id: string;
  type: 'standard' | 'ordered';
}

const RANK_ICONS = [
  { icon: Crown, color: 'text-yellow-500' },
  { icon: Medal, color: 'text-gray-400' },
  { icon: Award, color: 'text-amber-600' },
];

export function OrderedDataStorePage() {
  const { toast } = useToast();
  const [availableODS, setAvailableODS] = useState<DataStoreInfo[]>([]);
  const [selectedODS, setSelectedODS] = useState<string>('');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingODS, setLoadingODS] = useState(true);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [orderBy, setOrderBy] = useState<'asc' | 'desc'>('desc');
  const [selectedEntry, setSelectedEntry] = useState<LeaderboardEntry | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  // Add & Edit state
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [newEntryId, setNewEntryId] = useState('');
  const [newEntryValue, setNewEntryValue] = useState('');
  const [editEntryValue, setEditEntryValue] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);

  useEffect(() => {
    loadAvailableODS();
  }, []);

  useEffect(() => {
    if (selectedODS) {
      loadLeaderboard();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedODS, orderBy]);

  const loadAvailableODS = async () => {
    setLoadingODS(true);
    try {
      const res = await fetch('/api/datastore');
      const data = await res.json();
      const orderedStores = (data.dataStores || []).filter(
        (ds: DataStoreInfo) => ds.type === 'ordered'
      );
      setAvailableODS(orderedStores);
      if (orderedStores.length > 0 && !selectedODS) {
        setSelectedODS(orderedStores[0].id);
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to load OrderedDataStores', variant: 'destructive' });
    } finally {
      setLoadingODS(false);
    }
  };

  const loadLeaderboard = async () => {
    if (!selectedODS) return;
    setLoadingEntries(true);
    try {
      const url = `/api/ordered-datastore?name=${encodeURIComponent(selectedODS)}&orderBy=${orderBy}`;
      const res = await fetch(url);
      const data = await res.json();
      setEntries(data.orderedDataStoreEntries || []);
    } catch {
      toast({ title: 'Error', description: 'Failed to load leaderboard', variant: 'destructive' });
    } finally {
      setLoadingEntries(false);
    }
  };

  const handleAddEntry = async () => {
    if (!newEntryId.trim() || !newEntryValue.trim()) return;
    setSavingEntry(true);
    try {
      const res = await fetch('/api/ordered-datastore', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          datastoreName: selectedODS,
          key: newEntryId.trim(),
          value: Number(newEntryValue),
        }),
      });
      if (res.ok) {
        toast({ title: 'Success', description: 'Entry added successfully' });
        setAddDialogOpen(false);
        setNewEntryId('');
        setNewEntryValue('');
        loadLeaderboard();
      } else {
        throw new Error('Failed');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to add entry', variant: 'destructive' });
    } finally {
      setSavingEntry(false);
    }
  };

  const handleEditEntry = async () => {
    if (!selectedEntry || !editEntryValue.trim()) return;
    setSavingEntry(true);
    try {
      const res = await fetch('/api/ordered-datastore', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          datastoreName: selectedODS,
          key: selectedEntry.id,
          value: Number(editEntryValue),
        }),
      });
      if (res.ok) {
        toast({ title: 'Success', description: 'Entry updated successfully' });
        setEditDialogOpen(false);
        setEditEntryValue('');
        loadLeaderboard();
      } else {
        throw new Error('Failed');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to update entry', variant: 'destructive' });
    } finally {
      setSavingEntry(false);
    }
  };

  const handleDeleteEntry = async () => {
    if (!selectedEntry || !selectedODS) return;
    try {
      const res = await fetch(
        `/api/ordered-datastore?name=${encodeURIComponent(selectedODS)}&key=${encodeURIComponent(selectedEntry.id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        toast({ title: 'Success', description: 'Entry deleted successfully' });
        setDeleteDialogOpen(false);
        loadLeaderboard();
      } else {
        throw new Error('Failed to delete');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete entry', variant: 'destructive' });
    }
  };

  const handleResetLeaderboard = async () => {
    if (!selectedODS) return;
    try {
      for (const entry of entries) {
        await fetch(
          `/api/ordered-datastore?name=${encodeURIComponent(selectedODS)}&key=${encodeURIComponent(entry.id)}`,
          { method: 'DELETE' }
        );
      }
      toast({ title: 'Success', description: 'Leaderboard reset successfully' });
      setResetDialogOpen(false);
      setEntries([]);
    } catch {
      toast({ title: 'Error', description: 'Failed to reset leaderboard', variant: 'destructive' });
    }
  };

  // ✅ Filter by id atau username
  const filteredEntries = entries.filter((e) =>
    e.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (e.username && e.username.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">OrderedDataStore Manager</h1>
          <p className="text-muted-foreground">Auto-detected leaderboards from your game</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddDialogOpen(true)}
            disabled={!selectedODS}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Entry
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setResetDialogOpen(true)}
            disabled={entries.length === 0}
          >
            Reset All
          </Button>
        </div>
      </div>

      {/* ODS Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Select OrderedDataStore
          </CardTitle>
          <CardDescription>
            {loadingODS
              ? 'Loading available OrderedDataStores...'
              : `${availableODS.length} OrderedDataStore(s) detected`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingODS ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-4 w-48" />
            </div>
          ) : availableODS.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No OrderedDataStores found</p>
              <p className="text-sm mt-2">Make sure your game has OrderedDataStores configured</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <Select value={selectedODS} onValueChange={setSelectedODS}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an OrderedDataStore" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableODS.map((ods) => (
                        <SelectItem key={ods.id} value={ods.id}>
                          <div className="flex items-center gap-2">
                            <Trophy className="h-4 w-4" />
                            {ods.id}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setOrderBy(orderBy === 'desc' ? 'asc' : 'desc')}
                    title={`Sort: ${orderBy === 'desc' ? 'Descending' : 'Ascending'}`}
                  >
                    {orderBy === 'desc' ? <SortDesc className="h-4 w-4" /> : <SortAsc className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={loadLeaderboard}
                    disabled={!selectedODS || loadingEntries}
                  >
                    <RefreshCw className={`h-4 w-4 ${loadingEntries ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </div>
              {selectedODS && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="secondary" className="gap-1">
                    <Trophy className="h-3 w-3" />
                    {selectedODS}
                  </Badge>
                  <span>•</span>
                  <span>{entries.length} entries</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Leaderboard */}
      {selectedODS && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Medal className="h-5 w-5" />
                  Leaderboard
                </CardTitle>
                <CardDescription>Rankings from {selectedODS}</CardDescription>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search players..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 w-[200px] rounded-md border border-input bg-background text-sm"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingEntries ? (
              <div className="flex flex-col items-center justify-center h-[300px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="mt-4 text-muted-foreground">Loading leaderboard...</p>
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
                <Trophy className="h-12 w-12 mb-4 opacity-50" />
                <p>No entries found</p>
              </div>
            ) : (
              <>
                <ScrollArea className="h-[500px]">
                  <Table>
                    <TableHeader className="sticky top-0 bg-card">
                      <TableRow>
                        <TableHead className="w-[80px]">Rank</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead>Player ID</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                        <TableHead className="w-[120px] text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredEntries.map((entry, index) => {
                        const rank = index + 1;
                        const RankIcon = rank <= 3 ? RANK_ICONS[rank - 1]?.icon : null;
                        const rankColor = rank <= 3 ? RANK_ICONS[rank - 1]?.color : '';

                        return (
                          <TableRow key={entry.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {RankIcon ? <RankIcon className={`h-5 w-5 ${rankColor}`} /> : null}
                                <span className={`font-bold ${rankColor}`}>#{rank}</span>
                              </div>
                            </TableCell>
                            {/* ✅ Kolom Username */}
                            <TableCell>
                              {entry.username ? (
                                <div className="flex items-center gap-2">
                                  <User className="h-4 w-4 text-muted-foreground" />
                                  <span className="font-medium">{entry.username}</span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-sm">unknown</span>
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-sm text-muted-foreground">
                              {entry.id}
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge variant="secondary" className="text-lg">
                                {formatNumber(entry.value)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setSelectedEntry(entry);
                                    setEditEntryValue(String(entry.value));
                                    setEditDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setSelectedEntry(entry);
                                    setDeleteDialogOpen(true);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </ScrollArea>
                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <Button variant="outline" size="sm" disabled>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">{filteredEntries.length} entries</span>
                  <Button variant="outline" size="sm" disabled>
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Entry Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add Entry
            </DialogTitle>
            <DialogDescription>Add a new entry to {selectedODS}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="entry-id">Player ID</Label>
              <Input
                id="entry-id"
                placeholder="e.g., 123456789"
                value={newEntryId}
                onChange={(e) => setNewEntryId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-value">Value/Score</Label>
              <Input
                id="entry-value"
                type="number"
                placeholder="e.g., 1000"
                value={newEntryValue}
                onChange={(e) => setNewEntryValue(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddEntry} disabled={savingEntry || !newEntryId.trim() || !newEntryValue.trim()}>
              {savingEntry ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</> : 'Add Entry'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Entry Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Entry
            </DialogTitle>
            <DialogDescription>
              Editing entry for{' '}
              <span className="font-medium">{selectedEntry?.username || selectedEntry?.id}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-value">Value/Score</Label>
              <Input
                id="edit-value"
                type="number"
                value={editEntryValue}
                onChange={(e) => setEditEntryValue(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleEditEntry} disabled={savingEntry || !editEntryValue.trim()}>
              {savingEntry ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</> : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Entry Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the entry for{' '}
              <span className="font-medium">{selectedEntry?.username || selectedEntry?.id}</span>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteEntry}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Leaderboard Dialog */}
      <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Leaderboard</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reset the entire leaderboard? This will delete all entries from {selectedODS}. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResetLeaderboard}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Reset All
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}