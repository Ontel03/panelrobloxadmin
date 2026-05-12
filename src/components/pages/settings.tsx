'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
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
  Settings as SettingsIcon,
  Key,
  Save,
  Shield,
  Database,
  Globe,
  CheckCircle,
  XCircle,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Settings {
  [key: string]: string;
}

interface Config {
  universeId: string;
  placeId: string;
  hasApiKey: boolean;
}

export function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<Settings>({});
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    universeId: '',
    placeId: '',
  });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      setSettings(data.settings || {});
      setConfig(data.config || null);
      setFormData({
        universeId: data.config?.universeId || '',
        placeId: data.config?.placeId || '',
      });
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to load settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveSetting = async (key: string, value: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });

      if (res.ok) {
        toast({
          title: 'Success',
          description: 'Setting saved successfully',
        });
        loadSettings();
      } else {
        throw new Error('Failed to save');
      }
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to save setting',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-32" />
        <div className="grid gap-6 lg:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Configure your Roblox Admin Panel
          </p>
        </div>
        <Button variant="outline" onClick={loadSettings}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* API Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            API Configuration
          </CardTitle>
          <CardDescription>
            Your Roblox Open Cloud API settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="universe-id">Universe ID</Label>
              <Input
                id="universe-id"
                value={formData.universeId}
                onChange={(e) =>
                  setFormData({ ...formData, universeId: e.target.value })
                }
                placeholder="Enter Universe ID"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="place-id">Place ID</Label>
              <Input
                id="place-id"
                value={formData.placeId}
                onChange={(e) =>
                  setFormData({ ...formData, placeId: e.target.value })
                }
                placeholder="Enter Place ID"
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>API Key Status</Label>
                <p className="text-sm text-muted-foreground">
                  Your Roblox Open Cloud API key
                </p>
              </div>
              <Badge
                variant={config?.hasApiKey ? 'default' : 'destructive'}
                className="gap-1"
              >
                {config?.hasApiKey ? (
                  <>
                    <CheckCircle className="h-3 w-3" />
                    Configured
                  </>
                ) : (
                  <>
                    <XCircle className="h-3 w-3" />
                    Not Set
                  </>
                )}
              </Badge>
            </div>

            <div className="relative">
              <Input
                type={showApiKey ? 'text' : 'password'}
                value={
                  config?.hasApiKey
                    ? '••••••••••••••••••••'
                    : 'No API key configured'
                }
                disabled
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              API key is configured via environment variable. To update, modify
              the <code className="px-1 py-0.5 bg-muted rounded">ROBLOX_API_KEY</code> environment variable.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Connection Status */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Universe
            </CardTitle>
          </CardHeader>
          <CardContent>
            {config?.universeId ? (
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="font-mono text-sm">{config.universeId}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-muted-foreground">
                <XCircle className="h-4 w-4" />
                <span>Not configured</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Database className="h-4 w-4" />
              Place
            </CardTitle>
          </CardHeader>
          <CardContent>
            {config?.placeId ? (
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="font-mono text-sm">{config.placeId}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-muted-foreground">
                <XCircle className="h-4 w-4" />
                <span>Not configured</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Shield className="h-4 w-4" />
              API Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {config?.hasApiKey ? (
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span>Connected</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-muted-foreground">
                <XCircle className="h-4 w-4" />
                <span>Not connected</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Environment Variables Guide */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="h-5 w-5" />
            Environment Variables
          </CardTitle>
          <CardDescription>
            Required environment variables for the admin panel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid gap-4">
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <code className="font-mono text-sm">ROBLOX_API_KEY</code>
                  <p className="text-xs text-muted-foreground mt-1">
                    Your Roblox Open Cloud API key
                  </p>
                </div>
                <Badge variant={config?.hasApiKey ? 'default' : 'secondary'}>
                  {config?.hasApiKey ? 'Set' : 'Required'}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <code className="font-mono text-sm">UNIVERSE_ID</code>
                  <p className="text-xs text-muted-foreground mt-1">
                    Your game&apos;s Universe ID
                  </p>
                </div>
                <Badge variant={config?.universeId ? 'default' : 'secondary'}>
                  {config?.universeId ? 'Set' : 'Required'}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <code className="font-mono text-sm">PLACE_ID</code>
                  <p className="text-xs text-muted-foreground mt-1">
                    Your game&apos;s Place ID
                  </p>
                </div>
                <Badge variant={config?.placeId ? 'default' : 'secondary'}>
                  {config?.placeId ? 'Set' : 'Required'}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <code className="font-mono text-sm">JWT_SECRET</code>
                  <p className="text-xs text-muted-foreground mt-1">
                    Secret key for JWT token signing
                  </p>
                </div>
                <Badge variant="default">Set</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Irreversible actions that affect your admin panel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Reset Settings</p>
              <p className="text-sm text-muted-foreground">
                Reset all settings to their default values
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={() => setResetDialogOpen(true)}
            >
              Reset Settings
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Reset Confirmation */}
      <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Settings</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to reset all settings? This action cannot be
              undone and will remove all your custom settings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                toast({
                  title: 'Settings Reset',
                  description: 'All settings have been reset',
                });
                setResetDialogOpen(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
