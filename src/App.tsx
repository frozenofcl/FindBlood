import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { NotificationDrawer } from './components/NotificationDrawer';
import { AuthModal } from './components/AuthModal';
import { DevelopmentOverlay } from './components/DevelopmentOverlay';

import { LandingPage } from './views/LandingPage';
import { FindBloodPage } from './views/FindBloodPage';
import { CreateRequestPage } from './views/CreateRequestPage';
import { DonorDashboard } from './views/DonorDashboard';
import { SeekerDashboard } from './views/SeekerDashboard';
import { HospitalDashboard } from './views/HospitalDashboard';
import { AdminDashboard } from './views/AdminDashboard';
import { PrivacyPolicyPage } from './views/PrivacyPolicyPage';
import { TermsPage } from './views/TermsPage';

import type { BloodGroupType, NotificationItem } from './types';
import { api } from './services/api';
import { supabase } from './lib/supabase';
import { applyDocumentSeo, getRouteHref, parseLocationToRoute } from './seo/routeMeta';

const AppContent: React.FC = () => {
  const { user, isPasswordRecovery } = useAuth();

  const [initialRoute] = useState(() =>
    parseLocationToRoute(window.location.pathname, window.location.search)
  );
  const [currentView, setCurrentView] = useState<string>(initialRoute.view);
  const [viewParams, setViewParams] = useState<Record<string, unknown>>(initialRoute.params);

  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'recovery'>('login');

  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [devOverlayOpen, setDevOverlayOpen] = useState<boolean>(true);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    try {
      const notifs = await api.notifications.getNotifications();
      setNotifications(notifs);
    } catch {
      // Non-blocking notification fetch
    }
  }, [user]);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications, currentView]);

  // Live Realtime updates for user notifications
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void fetchNotifications();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, fetchNotifications]);

  // Open password reset modal automatically when user clicks Supabase recovery email link
  useEffect(() => {
    if (isPasswordRecovery) {
      setAuthModalMode('recovery');
      setAuthModalOpen(true);
    }
  }, [isPasswordRecovery]);

  // Keep page <title>, meta description, canonical URL, and Open Graph tags synced with current view
  useEffect(() => {
    applyDocumentSeo(currentView, viewParams);
  }, [currentView, viewParams]);

  // Support browser back/forward navigation across clean SPA URLs
  useEffect(() => {
    const handlePopState = () => {
      const next = parseLocationToRoute(window.location.pathname, window.location.search);
      setCurrentView(next.view);
      setViewParams(next.params);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (view: string, params?: Record<string, unknown>) => {
    const nextParams = params ?? {};
    setCurrentView(view);
    setViewParams(nextParams);

    const nextHref = getRouteHref(view, nextParams);
    const currentHref = `${window.location.pathname}${window.location.search}`;
    if (currentHref !== nextHref) {
      window.history.pushState({ view, params: nextParams }, '', nextHref);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleOpenEmergency = () => {
    handleNavigate('create-request', { emergency: true });
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenAuth={handleOpenAuth}
        onOpenEmergency={handleOpenEmergency}
        onToggleNotifications={() => setNotificationsOpen(true)}
        unreadCount={unreadCount}
      />

      <main className="flex-1">
        {currentView === 'landing' && (
          <LandingPage
            onNavigate={handleNavigate}
            onOpenAuth={handleOpenAuth}
            onOpenEmergency={handleOpenEmergency}
          />
        )}

        {currentView === 'find-blood' && (
          <FindBloodPage
            initialBloodGroup={(viewParams.bloodGroup as BloodGroupType) || 'O+'}
            onNavigate={handleNavigate}
            onOpenEmergency={handleOpenEmergency}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'create-request' && (
          <CreateRequestPage
            isEmergencyDefault={!!viewParams.emergency}
            onNavigate={handleNavigate}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'donor-dashboard' && (
          <DonorDashboard
            onNavigate={handleNavigate}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'seeker-dashboard' && (
          <SeekerDashboard
            onNavigate={handleNavigate}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'hospital-dashboard' && (
          <HospitalDashboard
            onNavigate={handleNavigate}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'admin-dashboard' && (
          <AdminDashboard onNavigate={handleNavigate} />
        )}

        {currentView === 'privacy' && (
          <PrivacyPolicyPage onNavigate={handleNavigate} />
        )}

        {currentView === 'terms' && (
          <TermsPage onNavigate={handleNavigate} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onNavigate={handleNavigate}
        onSuccess={() => {
          setAuthModalOpen(false);
          void fetchNotifications();
        }}
      />

      <NotificationDrawer
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
        onRefresh={fetchNotifications}
        onNavigate={handleNavigate}
      />

      <DevelopmentOverlay
        isOpen={devOverlayOpen && !isPasswordRecovery}
        onDismiss={() => setDevOverlayOpen(false)}
        onReopen={() => setDevOverlayOpen(true)}
      />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
