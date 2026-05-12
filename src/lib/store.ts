import { create } from 'zustand';

export type Page = 'dashboard' | 'datastore' | 'ordered-datastore' | 'products' | 'analytics' | 'settings' | 'audit-logs';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AppState {
  // Auth
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // UI
  currentPage: Page;
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  
  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setCurrentPage: (page: Page) => void;
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  logout: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Auth
  user: null,
  isAuthenticated: false,
  isLoading: true,
  
  // UI
  currentPage: 'dashboard',
  sidebarOpen: true,
  theme: 'system',
  
  // Actions
  setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false }),
  setLoading: (loading) => set({ isLoading: loading }),
  setCurrentPage: (page) => set({ currentPage: page }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setTheme: (theme) => set({ theme }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));
