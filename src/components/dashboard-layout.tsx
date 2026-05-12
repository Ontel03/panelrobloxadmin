'use client';

import { useEffect, useState } from 'react';
import { useAppStore, Page } from '@/lib/store';
import { DashboardPage } from '@/components/pages/dashboard';
import { DataStorePage } from '@/components/pages/datastore';
import { OrderedDataStorePage } from '@/components/pages/ordered-datastore';
import { ProductsPage } from '@/components/pages/products';
import { AnalyticsPage } from '@/components/pages/analytics';
import { SettingsPage } from '@/components/pages/settings';
import { AuditLogsPage } from '@/components/pages/audit-logs';
import { ServersPage } from '@/components/pages/servers';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  LayoutDashboard,
  Database,
  Trophy,
  Package,
  BarChart3,
  Settings,
  FileText,
  Menu,
  LogOut,
  Moon,
  Sun,
  Monitor,
  Gamepad2,
  ChevronLeft,
  ChevronRight,
  Server,
} from 'lucide-react';
import { useTheme } from 'next-themes';

const menuItems: { id: Page; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'datastore', label: 'DataStore Manager', icon: Database },
  { id: 'ordered-datastore', label: 'OrderedDataStore', icon: Trophy },
  { id: 'products', label: 'Developer Products', icon: Package },
  { id: 'analytics', label: 'Game Analytics', icon: BarChart3 },
  { id: 'servers', label: 'Server Manager', icon: Server },
  { id: 'audit-logs', label: 'Audit Logs', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function NavItem({ item, collapsed }: { item: typeof menuItems[0]; collapsed: boolean }) {
  const { currentPage, setCurrentPage } = useAppStore();
  const isActive = currentPage === item.id;
  const Icon = item.icon;

  return (
    <Button
      variant={isActive ? 'secondary' : 'ghost'}
      className={`w-full justify-start gap-3 ${collapsed ? 'px-3' : ''}`}
      onClick={() => setCurrentPage(item.id)}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span>{item.label}</span>}
    </Button>
  );
}

function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={`p-4 border-b ${collapsed ? 'px-2' : ''}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h2 className="font-bold text-lg truncate">Roblox Admin</h2>
              <p className="text-xs text-muted-foreground truncate">Game Management</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-4">
        <nav className={`space-y-1 px-2 ${collapsed ? 'space-y-2' : ''}`}>
          {menuItems.map((item) => (
            <NavItem key={item.id} item={item} collapsed={collapsed} />
          ))}
        </nav>
      </ScrollArea>
    </div>
  );
}

function Header() {
  const { user, setCurrentPage } = useAppStore();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(function handleMount() {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  };

  return (
    <header className="h-16 border-b bg-card/50 backdrop-blur-sm flex items-center justify-between px-4 lg:px-6 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        {/* Mobile menu */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <Sidebar collapsed={false} />
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme Switcher */}
        {mounted && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                {theme === 'dark' ? (
                  <Moon className="h-5 w-5" />
                ) : theme === 'light' ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Monitor className="h-5 w-5" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTheme('light')}>
                <Sun className="mr-2 h-4 w-4" />
                Light
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('dark')}>
                <Moon className="mr-2 h-4 w-4" />
                Dark
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('system')}>
                <Monitor className="mr-2 h-4 w-4" />
                System
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <Separator orientation="vertical" className="h-8" />

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                  {user?.name?.charAt(0).toUpperCase() || 'A'}
                </AvatarFallback>
              </Avatar>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium">{user?.name || 'Admin'}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span>{user?.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{user?.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setCurrentPage('settings')}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function PageContent() {
  const { currentPage } = useAppStore();

  switch (currentPage) {
    case 'dashboard':
      return <DashboardPage />;
    case 'datastore':
      return <DataStorePage />;
    case 'ordered-datastore':
      return <OrderedDataStorePage />;
    case 'products':
      return <ProductsPage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'servers':
      return <ServersPage />;
    case 'settings':
      return <SettingsPage />;
    case 'audit-logs':
      return <AuditLogsPage />;
    default:
      return <DashboardPage />;
  }
}

export function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen flex bg-muted/30">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r bg-card transition-all duration-300 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-64'
        }`}
      >
        <Sidebar collapsed={sidebarCollapsed} />
        
        {/* Collapse Button */}
        <div className="p-2 border-t">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-center"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4 mr-2" />
                <span>Collapse</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <PageContent />
        </main>
        
        {/* Footer */}
        <footer className="border-t py-4 px-6 text-center text-sm text-muted-foreground bg-card">
          <p>Roblox Admin Panel &copy; {new Date().getFullYear()} | Powered by Roblox Open Cloud API</p>
        </footer>
      </div>
    </div>
  );
}
