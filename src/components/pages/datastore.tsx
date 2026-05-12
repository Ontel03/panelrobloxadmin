'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Database,
  Search,
  Eye,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Key,
  FileJson,
  RefreshCw,
  Plus,
  Trophy,
  Zap,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DataStore {
  id: string;
  type: 'standard' | 'ordered';
}

interface DataStoreKey {
  id: string;
  key?: string;
  scope?: string;
  value?: string | number;
  createTime?: string;
}

interface DataStoreValue {
  value: string;
  revisionId?: string;
}

export function DataStorePage() {
  const { toast } = useToast();
  const [datastores, setDatastores] = useState<DataStore[]>([]);
  const [selectedDataStore, setSelectedDataStore] = useState<string>('');
  const [selectedType, setSelectedType] = useState<'standard' | 'ordered'>('standard');
  const [keys, setKeys] = useState<DataStoreKey[]>([]);
  const [selectedKey, setSelectedKey] = useState<DataStoreKey | null>(null);
  const [keyValue, setKeyValue] = useState<DataStoreValue | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [loadingValue, setLoadingValue] = useState(false);

  // Dialogs
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editValue, setEditValue] = useState('');

  // Check Ordered DataStore
  const [checkODSOpen, setCheckODSOpen] = useState(false);
  const [checkODSName, setCheckODSName] = useState('');
  const [checkingODS, setCheckingODS] = useState(false);

  // Add Entry (for ordered DS)
  const [addEntryOpen, setAddEntryOpen] = useState(false);
  const [newEntryId, setNewEntryId] = useState('');
  const [newEntryValue, setNewEntryValue] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);

  // Load datastores
  useEffect(() => {
    async function loadDataStores() {
      setLoading(true);
      try {
        const res = await fetch('/api/datastore');
        const data = await res.json();
        setDatastores(data.dataStores || []);
      } catch {
        toast({ title: 'Error', description: 'Failed to load datastores', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    }
    loadDataStores();
  }, [toast]);

  useEffect(() => {
    if (selectedDataStore && selectedType) {
      loadKeys();
    }
  }, [selectedDataStore, selectedType]);

  const loadKeys = async () => {
    if (!selectedDataStore) return;
    setLoadingKeys(true);
    try {
      const url = `/api/datastore/keys?name=${encodeURIComponent(selectedDataStore)}&type=${selectedType}`;
      const res = await fetch(url);
      const data = await res.json();
      setKeys(data.datastoreEntries || data.dataStoreEntries || []);
    } catch {
      toast({ title: 'Error', description: 'Failed to load keys', variant: 'destructive' });
    } finally {
      setLoadingKeys(false);
    }
  };

  const handleViewKey = async (key: DataStoreKey) => {
    setSelectedKey(key);
    setLoadingValue(true);
    setViewDialogOpen(true);
    try {
      const res = await fetch(
        `/api/datastore/value?name=${encodeURIComponent(selectedDataStore)}&key=${encodeURIComponent(key.id)}&type=${selectedType}`
      );
      const data = await res.json();
      setKeyValue(data);
    } catch {
      toast({ title: 'Error', description: 'Failed to load value', variant: 'destructive' });
    } finally {
      setLoadingValue(false);
    }
  };

  const handleEditKey = async (key: DataStoreKey) => {
    setSelectedKey(key);
    setLoadingValue(true);
    setEditDialogOpen(true);
    try {
      const res = await fetch(
        `/api/datastore/value?name=${encodeURIComponent(selectedDataStore)}&key=${encodeURIComponent(key.id)}&type=${selectedType}`
      );
      const data = await res.json();
      setKeyValue(data);
      setEditValue(data.value || String(key.value || ''));
    } catch {
      toast({ title: 'Error', description: 'Failed to load value', variant: 'destructive' });
    } finally {
      setLoadingValue(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedKey) return;
    try {
const res = await fetch('/api/datastore/value', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        datastoreName: selectedDataStore,
        entryKey: newEntryId.trim(),
        value: Number(newEntryValue),
        type: 'ordered',
      }),
    });
    
    console.log('[DEBUG] Add entry status:', res.status);
    const data = await res.json();
    console.log('[DEBUG] Add entry response:', data);
      if (res.ok) {
        toast({ title: 'Success', description: 'Value saved successfully' });
        setEditDialogOpen(false);
        setKeyValue(null);
        setEditValue('');
      } else {
        throw new Error('Failed to save');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to save value', variant: 'destructive' });
    }
  };

  const handleDeleteKey = async () => {
    if (!selectedKey) return;
    try {
      const res = await fetch(
        `/api/datastore/value?name=${encodeURIComponent(selectedDataStore)}&key=${encodeURIComponent(selectedKey.id)}&type=${selectedType}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        toast({ title: 'Success', description: 'Key deleted successfully' });
        setDeleteDialogOpen(false);
        loadKeys();
      } else {
        throw new Error('Failed to delete');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to delete key', variant: 'destructive' });
    }
  };

const handleAddEntry = async () => {
  if (!newEntryId.trim() || !newEntryValue.trim()) return;
  setSavingEntry(true);
  try {
    const res = await fetch('/api/datastore/value', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        datastoreName: selectedDataStore,
        entryKey: newEntryId.trim(),
        value: Number(newEntryValue),
        type: 'ordered',
      }),
    });
    if (res.ok) {
      toast({ title: 'Success', description: 'Entry added successfully' });
      setAddEntryOpen(false);
      setNewEntryId('');
      setNewEntryValue('');
      loadKeys();
    } else {
      const data = await res.json();
      throw new Error(data.error || 'Failed');
    }
  } catch (e) {
    toast({ title: 'Error', description: String(e), variant: 'destructive' });
  } finally {
    setSavingEntry(false);
  }
};

  const handleCheckODS = async () => {
    if (!checkODSName.trim()) return;
    setCheckingODS(true);
    try {
      const res = await fetch(`/api/datastore/keys?name=${encodeURIComponent(checkODSName.trim())}&type=ordered`);
      const data = await res.json();
      if (res.ok && !data.error) {
        const exists = datastores.some(ds => ds.id === checkODSName.trim() && ds.type === 'ordered');
        if (!exists) {
          setDatastores(prev => [...prev, { id: checkODSName.trim(), type: 'ordered' }]);
        }
        toast({ title: 'Success', description: `"${checkODSName.trim()}" found and added!` });
        setCheckODSOpen(false);
        setCheckODSName('');
      } else {
        toast({ title: 'Not Found', description: `"${checkODSName.trim()}" not found or inaccessible.`, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to check Ordered DataStore', variant: 'destructive' });
    } finally {
      setCheckingODS(false);
    }
  };

  const formatJson = (value: string | object) => {
    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(value, null, 2);
    }
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return String(value ?? '');
    }
  };

  const standardDS = datastores.filter((ds) => ds.type === 'standard');
  const orderedDS = datastores.filter((ds) => ds.type === 'ordered');
  const filteredKeys = keys.filter((k) =>
  k.id.toLowerCase().includes(searchQuery.toLowerCase())
);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">DataStore Manager</h1>
          <p className="text-muted-foreground">Auto-detected DataStores from your Roblox game</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Database className="h-3 w-3" />
            {datastores.length} DataStores
          </Badge>
          <Button variant="outline" size="sm" onClick={() => setCheckODSOpen(true)} className="gap-1">
            <Trophy className="h-4 w-4 text-yellow-500" />
            Check Ordered DS
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* DataStore List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              DataStores
            </CardTitle>
            <CardDescription>
              {loading ? 'Loading...' : `${datastores.length} detected`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <Tabs defaultValue="all" className="w-full">
                <TabsList className="w-full">
                  <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
                  <TabsTrigger value="standard" className="flex-1">Standard</TabsTrigger>
                  <TabsTrigger value="ordered" className="flex-1">Ordered</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="mt-4">
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-1">
                      {datastores.map((ds) => (
                        <Button
                          key={ds.id}
                          variant={selectedDataStore === ds.id ? 'secondary' : 'ghost'}
                          className="w-full justify-start"
                          onClick={() => { setSelectedDataStore(ds.id); setSelectedType(ds.type); setKeys([]); setSearchQuery(''); }}
                        >
                          {ds.type === 'ordered' ? (
                            <Trophy className="h-4 w-4 mr-2 text-yellow-500" />
                          ) : (
                            <Database className="h-4 w-4 mr-2" />
                          )}
                          <span className="truncate flex-1 text-left">{ds.id}</span>
                          <Badge variant="outline" className="ml-2 text-xs">
                            {ds.type === 'ordered' ? 'ODS' : 'STD'}
                          </Badge>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="standard" className="mt-4">
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-1">
                      {standardDS.map((ds) => (
                        <Button
                          key={ds.id}
                          variant={selectedDataStore === ds.id ? 'secondary' : 'ghost'}
                          className="w-full justify-start"
                          onClick={() => { setSelectedDataStore(ds.id); setSelectedType('standard'); setKeys([]); }}
                        >
                          <Database className="h-4 w-4 mr-2" />
                          <span className="truncate">{ds.id}</span>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="ordered" className="mt-4">
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-1">
                      {orderedDS.map((ds) => (
                        <Button
                          key={ds.id}
                          variant={selectedDataStore === ds.id ? 'secondary' : 'ghost'}
                          className="w-full justify-start"
                          onClick={() => { setSelectedDataStore(ds.id); setSelectedType('ordered'); setKeys([]); }}
                        >
                          <Trophy className="h-4 w-4 mr-2 text-yellow-500" />
                          <span className="truncate">{ds.id}</span>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>

        {/* Keys List */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {selectedType === 'ordered' ? (
                    <Trophy className="h-5 w-5 text-yellow-500" />
                  ) : (
                    <Key className="h-5 w-5" />
                  )}
                  {selectedType === 'ordered' ? 'Leaderboard Entries' : 'Keys'}
                </CardTitle>
                <CardDescription>
                  {selectedDataStore ? `${selectedDataStore} (${selectedType})` : 'Select a datastore first'}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {/* ✅ Tombol Add Entry hanya muncul kalau ordered */}
                {selectedDataStore && selectedType === 'ordered' && (
                  <Button variant="outline" size="sm" onClick={() => setAddEntryOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Entry
                  </Button>
                )}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 w-[180px]"
                  />
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => loadKeys()}
                  disabled={!selectedDataStore || loadingKeys}
                >
                  <RefreshCw className={`h-4 w-4 ${loadingKeys ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {!selectedDataStore ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
                <Zap className="h-12 w-12 mb-4 opacity-50" />
                <p>Select a datastore to view {selectedType === 'ordered' ? 'entries' : 'keys'}</p>
              </div>
            ) : loadingKeys ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filteredKeys.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
                <Key className="h-12 w-12 mb-4 opacity-50" />
                <p>No {selectedType === 'ordered' ? 'entries' : 'keys'} found</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID/Key</TableHead>
                      {selectedType === 'ordered' && (
                        <TableHead className="text-right">Value/Score</TableHead>
                      )}
                      {selectedType === 'standard' && (
                        <TableHead>Scope</TableHead>
                      )}
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredKeys.map((key) => (
                      <TableRow key={key.id}>
                        <TableCell className="font-mono text-sm">{key.id}</TableCell>
                        {selectedType === 'ordered' && (
                          <TableCell className="text-right">
                            <Badge variant="secondary">
                              {typeof key.value === 'number' ? key.value.toLocaleString() : key.value}
                            </Badge>
                          </TableCell>
                        )}
                        {selectedType === 'standard' && (
                          <TableCell>
                            <Badge variant="outline">{key.scope || 'global'}</Badge>
                          </TableCell>
                        )}
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" onClick={() => handleViewKey(key)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleEditKey(key)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => { setSelectedKey(key); setDeleteDialogOpen(true); }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="flex items-center justify-between mt-4">
                  <Button variant="outline" size="sm" disabled>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {filteredKeys.length} {selectedType === 'ordered' ? 'entries' : 'keys'}
                  </span>
                  <Button variant="outline" size="sm" disabled>
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileJson className="h-5 w-5" />
              View Value
            </DialogTitle>
            <DialogDescription>
              Key: <code className="font-mono">{selectedKey?.id}</code>
              <Badge variant="outline" className="ml-2">{selectedType}</Badge>
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            {loadingValue ? (
              <Skeleton className="h-[200px] w-full" />
            ) : (
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-auto">
                {keyValue
                  ? (selectedType === 'ordered' ? String(keyValue.value) : formatJson(keyValue.value))
                  : 'No value'}
              </pre>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Value
            </DialogTitle>
            <DialogDescription>
              Key: <code className="font-mono">{selectedKey?.id}</code>
              <Badge variant="outline" className="ml-2">{selectedType}</Badge>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {loadingValue ? (
              <Skeleton className="h-[200px] w-full" />
            ) : selectedType === 'ordered' ? (
              <div className="space-y-2">
                <Label>Score/Value</Label>
                <Input
                  type="number"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  placeholder="Enter numeric value"
                />
              </div>
            ) : (
              <Textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="font-mono text-sm min-h-[200px]"
                placeholder="Enter JSON value..."
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveEdit}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <code className="font-mono">{selectedKey?.id}</code>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteKey}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Entry Dialog (ordered only) */}
      <Dialog open={addEntryOpen} onOpenChange={setAddEntryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add Entry
            </DialogTitle>
            <DialogDescription>
              Add a new entry to <code className="font-mono">{selectedDataStore}</code>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-entry-id">Player ID</Label>
              <Input
                id="new-entry-id"
                placeholder="e.g., 123456789"
                value={newEntryId}
                onChange={(e) => setNewEntryId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-entry-value">Value/Score</Label>
              <Input
                id="new-entry-value"
                type="number"
                placeholder="e.g., 1000"
                value={newEntryValue}
                onChange={(e) => setNewEntryValue(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddEntryOpen(false)}>Cancel</Button>
            <Button
              onClick={handleAddEntry}
              disabled={savingEntry || !newEntryId.trim() || !newEntryValue.trim()}
            >
              {savingEntry ? (
                <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Saving...</>
              ) : (
                'Add Entry'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Check Ordered DataStore Dialog */}
      <Dialog open={checkODSOpen} onOpenChange={setCheckODSOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              Check Ordered DataStore
            </DialogTitle>
            <DialogDescription>
              Enter the name of an OrderedDataStore to check if it exists in your game.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ods-name">Ordered DataStore Name</Label>
              <Input
                id="ods-name"
                placeholder="e.g., Leaderboard, BestTime, Summits"
                value={checkODSName}
                onChange={(e) => setCheckODSName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCheckODS()}
              />
            </div>
            <div className="bg-muted p-3 rounded-lg text-sm text-muted-foreground">
              <p className="font-medium mb-2">How to find the name:</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Open Roblox Studio</li>
                <li>Go to your game script</li>
                <li>Look for: <code className="bg-background px-1 rounded">DataStoreService:GetOrderedDataStore("nama")</code></li>
                <li>The name inside the quotes is your OrderedDataStore name</li>
              </ol>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckODSOpen(false)}>Cancel</Button>
            <Button onClick={handleCheckODS} disabled={checkingODS || !checkODSName.trim()}>
              {checkingODS ? (
                <><RefreshCw className="mr-2 h-4 w-4 animate-spin" />Checking...</>
              ) : (
                'Check'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}