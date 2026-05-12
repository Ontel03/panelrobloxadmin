'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { LoginScreen } from '@/components/login-screen';
import { DashboardLayout } from '@/components/dashboard-layout';
import { ThemeProvider } from 'next-themes';

export default function Home() {
  const { isAuthenticated, isLoading, setUser } = useAppStore();
  const [mounted, setMounted] = useState(false);
  const authChecked = useRef(false);

  // Use a callback to set mounted state after initial render
  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, [setUser]);

  useEffect(function handleMount() {
    // Defer state updates to after the effect
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(function handleAuthCheck() {
    if (!mounted || authChecked.current) return;
    authChecked.current = true;
    checkAuth();
  }, [mounted, checkAuth]);

  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      {isAuthenticated ? <DashboardLayout /> : <LoginScreen />}
    </ThemeProvider>
  );
}
