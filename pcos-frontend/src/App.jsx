import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import AppHeader from './components/AppHeader';
import MobileBottomNav from './components/MobileBottomNav';
import MobileDrawer from './components/MobileDrawer';
import QuickLogModal from './components/QuickLogModal';
import PageSkeleton from './components/PageSkeleton';
import Toast from './components/Toast';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useScrollTop } from './hooks/useScrollTop';
import { useKeyboardOpen } from './hooks/useKeyboardOpen';

// Immediate Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';

// Code-split authenticated modules for faster initial load
const CycleTrackerPage = lazy(() => import('./pages/CycleTrackerPage'));
const SymptomTrackerPage = lazy(() => import('./pages/SymptomTrackerPage'));
const LifestyleTrackerPage = lazy(() => import('./pages/LifestyleTrackerPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const RiskAssessmentPage = lazy(() => import('./pages/RiskAssessmentPage'));
const PersonalizedPathPage = lazy(() => import('./pages/PersonalizedPathPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

import { api, setAuthExpiredHandler } from './services/api';

const PUBLIC_ROUTES = ['landing', 'login', 'signup', 'about', 'contact'];
const VALID_ROUTES = [
  'landing', 'login', 'signup', 'about', 'contact',
  'dashboard', 'cycle', 'symptoms', 'lifestyle',
  'analytics', 'risk', 'personalized', 'reports', 'profile'
];

const ROUTE_TITLES = {
  landing: 'PCOS & Cycle Health Companion',
  login: 'Log In',
  signup: 'Create Account',
  about: 'About Platform',
  contact: 'Contact Us',
  dashboard: 'Dashboard',
  cycle: 'Cycle Tracker',
  symptoms: 'Symptom Tracker',
  lifestyle: 'Lifestyle Tracker',
  analytics: 'Analytics',
  risk: 'Risk Assessment',
  personalized: 'Personalized Path',
  reports: 'Doctor Reports',
  profile: 'Profile',
};

const getRouteFromHash = () => {
  if (typeof window === 'undefined') return 'landing';
  const raw = window.location.hash.replace(/^#\/?/, '').split(/[?#]/)[0].trim().toLowerCase();
  return VALID_ROUTES.includes(raw) ? raw : 'landing';
};

export default function App() {
  const [user, setUser] = useState(() => api.getUser());
  const [currentRoute, setCurrentRoute] = useState(() => {
    const initial = getRouteFromHash();
    const initialUser = api.getUser();
    if (!initialUser && !PUBLIC_ROUTES.includes(initial)) {
      return 'login';
    }
    return initial;
  });
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [isToastPaused, setIsToastPaused] = useState(false);
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  const scrollRef = useRef(null);
  const userRef = useRef(user);
  userRef.current = user;
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const isAppView = Boolean(user) && !PUBLIC_ROUTES.includes(currentRoute);

  const syncHash = useCallback((route, replace = false) => {
    if (typeof window === 'undefined') return;
    const nextHash = `#/${route}`;
    if (window.location.hash === nextHash) return;
    try {
      if (replace) {
        window.history.replaceState({ route }, '', nextHash);
      } else {
        window.history.pushState({ route }, '', nextHash);
      }
    } catch {
      if (replace) {
        window.location.replace(nextHash);
      } else {
        window.location.hash = nextHash;
      }
    }
  }, []);

  useKeyboardOpen(isAppView);
  useScrollTop(scrollRef, currentRoute, ROUTE_TITLES);

  useEffect(() => {
    syncHash(currentRoute, true);
    const handlePopOrHash = () => {
      const target = getRouteFromHash();
      const activeUser = userRef.current;
      setIsMobileDrawerOpen(false);
      setIsQuickLogOpen(false);
      if (!activeUser && !PUBLIC_ROUTES.includes(target)) {
        setCurrentRoute('login');
        syncHash('login', true);
        return;
      }
      setCurrentRoute(target);
    };
    window.addEventListener('popstate', handlePopOrHash);
    window.addEventListener('hashchange', handlePopOrHash);
    return () => {
      window.removeEventListener('popstate', handlePopOrHash);
      window.removeEventListener('hashchange', handlePopOrHash);
    };
  }, [syncHash]);

  useEffect(() => {
    document.documentElement.dataset.shell = isAppView ? 'app' : 'public';
  }, [isAppView]);

  useEffect(() => {
    if (isDesktop && isMobileDrawerOpen) {
      setIsMobileDrawerOpen(false);
    }
  }, [isDesktop, isMobileDrawerOpen]);

  const showToast = useCallback((message, type = 'success') => {
    setIsToastPaused(false);
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast.message || isToastPaused) return undefined;
    const duration = toast.type === 'error' ? 6500 : 4500;
    const timer = setTimeout(() => {
      setToast({ message: '', type: 'success' });
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, isToastPaused]);

  // Register global 401 handler for expired/invalid JWTs
  useEffect(() => {
    setAuthExpiredHandler((message) => {
      setUser(null);
      setIsQuickLogOpen(false);
      setIsMobileDrawerOpen(false);
      setCurrentRoute('login');
      syncHash('login', true);
      showToast(message || 'Your session has expired. Please log in again.', 'error');
    });
    return () => setAuthExpiredHandler(null);
  }, [showToast, syncHash]);

  // Verify persisted token with backend on startup if a user session exists
  useEffect(() => {
    const token = localStorage.getItem('pcos_token');
    if (token && user) {
      api.verifySession().then((verifiedUser) => {
        if (verifiedUser) {
          setUser(verifiedUser);
        }
      });
    } else if (!token && user) {
      api.logout();
      setUser(null);
    }
  }, []);

  // Fallback invalid or unauthorized routes cleanly
  useEffect(() => {
    if (!VALID_ROUTES.includes(currentRoute)) {
      const fallback = user ? 'dashboard' : 'landing';
      setCurrentRoute(fallback);
      syncHash(fallback, true);
      return;
    }
    if (!user && !PUBLIC_ROUTES.includes(currentRoute)) {
      setCurrentRoute('login');
      syncHash('login', true);
    }
  }, [currentRoute, user, syncHash]);

  const handleLoginSuccess = (userData, token) => {
    setUser(userData);
    localStorage.setItem('pcos_user', JSON.stringify(userData));
    if (token) localStorage.setItem('pcos_token', token);
    setDataVersion((v) => v + 1);
    setCurrentRoute('dashboard');
    syncHash('dashboard', true);
  };

  const handleDemoLogin = async () => {
    try {
      const data = await api.demoLogin();
      handleLoginSuccess(data.user, data.access_token);
      showToast(`Signed in to demo profile (${data.user.full_name}).`);
    } catch (err) {
      showToast(err.message || 'Could not start demo session.', 'error');
    }
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setIsMobileDrawerOpen(false);
    setIsQuickLogOpen(false);
    showToast('Logged out safely.');
    setCurrentRoute('landing');
    syncHash('landing', true);
  };

  const navigateTo = (route) => {
    if (!VALID_ROUTES.includes(route)) {
      const fallback = user ? 'dashboard' : 'landing';
      setCurrentRoute(fallback);
      syncHash(fallback, true);
      return;
    }
    if (!user && !PUBLIC_ROUTES.includes(route)) {
      setIsMobileDrawerOpen(false);
      setIsQuickLogOpen(false);
      setCurrentRoute('login');
      syncHash('login', true);
      return;
    }
    if (route === 'dashboard') {
      setDataVersion((v) => v + 1);
    }
    setIsMobileDrawerOpen(false);
    setIsQuickLogOpen(false);
    if (route !== currentRoute) {
      setCurrentRoute(route);
      syncHash(route, false);
    }
  };

  return (
    <div className="min-h-app bg-[#F8FAFC] text-slate-900 flex flex-col font-sans selection:bg-teal-100 selection:text-teal-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-teal-700 focus:text-white focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
        onPauseChange={setIsToastPaused}
      />

      <QuickLogModal
        isOpen={isQuickLogOpen}
        onClose={() => setIsQuickLogOpen(false)}
        onLogSaved={() => setDataVersion((v) => v + 1)}
        onShowToast={showToast}
      />

      {!isAppView ? (
        <>
          <Navbar
            currentRoute={currentRoute}
            setCurrentRoute={navigateTo}
            user={user}
            onLogout={handleLogout}
          />
          <main id="main-content" tabIndex={-1} className="flex-grow outline-none">
            {currentRoute === 'landing' && (
              <LandingPage setCurrentRoute={navigateTo} onDemoLogin={handleDemoLogin} user={user} />
            )}
            {currentRoute === 'login' && (
              <LoginPage
                setCurrentRoute={navigateTo}
                onLoginSuccess={handleLoginSuccess}
                onDemoLogin={handleDemoLogin}
                onShowToast={showToast}
              />
            )}
            {currentRoute === 'signup' && (
              <SignupPage
                setCurrentRoute={navigateTo}
                onLoginSuccess={handleLoginSuccess}
                onShowToast={showToast}
              />
            )}
            {currentRoute === 'about' && (
              <AboutPage setCurrentRoute={navigateTo} />
            )}
            {currentRoute === 'contact' && (
              <ContactPage setCurrentRoute={navigateTo} onShowToast={showToast} />
            )}
          </main>
        </>
      ) : (
        <div className="flex min-h-app lg:h-app lg:overflow-hidden print:h-auto print:overflow-visible print:block">
          {/* Desktop Sidebar */}
          <Sidebar
            currentRoute={currentRoute}
            setCurrentRoute={navigateTo}
            onLogout={handleLogout}
            user={user}
          />

          {/* Mobile & Tablet Drawer */}
          <MobileDrawer
            isOpen={isMobileDrawerOpen}
            onClose={() => setIsMobileDrawerOpen(false)}
            currentRoute={currentRoute}
            setCurrentRoute={navigateTo}
            onLogout={handleLogout}
            onOpenQuickLog={() => setIsQuickLogOpen(true)}
            user={user}
          />

          {/* Right Main Panel */}
          <div
            ref={scrollRef}
            className="flex-1 min-w-0 flex flex-col lg:overflow-y-auto lg:scroll-gutter overscroll-contain print:overflow-visible"
          >
            <AppHeader
              user={user}
              currentRoute={currentRoute}
              setCurrentRoute={navigateTo}
              isDrawerOpen={isMobileDrawerOpen}
              onOpenQuickLog={() => setIsQuickLogOpen(true)}
              onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
            />

            <main id="main-content" tabIndex={-1} className="flex-1 pb-shell outline-none">
              <Suspense fallback={<PageSkeleton variant={currentRoute} />}>
                {currentRoute === 'dashboard' && (
                  <DashboardPage
                    key={`dash-${dataVersion}`}
                    user={user}
                    onOpenQuickLog={() => setIsQuickLogOpen(true)}
                    setCurrentRoute={navigateTo}
                    onShowToast={showToast}
                  />
                )}
                {currentRoute === 'cycle' && (
                  <CycleTrackerPage
                    key={`cycle-${dataVersion}`}
                    onOpenQuickLog={() => setIsQuickLogOpen(true)}
                    onShowToast={showToast}
                  />
                )}
                {currentRoute === 'symptoms' && (
                  <SymptomTrackerPage
                    key={`sym-${dataVersion}`}
                    onShowToast={showToast}
                    setCurrentRoute={navigateTo}
                  />
                )}
                {currentRoute === 'lifestyle' && (
                  <LifestyleTrackerPage
                    key={`life-${dataVersion}`}
                    onShowToast={showToast}
                  />
                )}
                {currentRoute === 'analytics' && (
                  <AnalyticsPage
                    key={`analytics-${dataVersion}`}
                    setCurrentRoute={navigateTo}
                    onShowToast={showToast}
                  />
                )}
                {currentRoute === 'risk' && (
                  <RiskAssessmentPage
                    setCurrentRoute={navigateTo}
                    onShowToast={showToast}
                  />
                )}
                {currentRoute === 'personalized' && (
                  <PersonalizedPathPage
                    user={user}
                    setCurrentRoute={navigateTo}
                    onShowToast={showToast}
                  />
                )}
                {currentRoute === 'reports' && (
                  <ReportsPage
                    user={user}
                    onShowToast={showToast}
                  />
                )}
                {currentRoute === 'profile' && (
                  <ProfilePage
                    user={user}
                    onUpdateUser={(updated) => {
                      const newUser = { ...user, ...updated };
                      setUser(newUser);
                      localStorage.setItem('pcos_user', JSON.stringify(newUser));
                    }}
                    onLogout={handleLogout}
                    onShowToast={showToast}
                  />
                )}
              </Suspense>
            </main>
          </div>

          {/* Mobile & Tablet Fixed Bottom Navigation */}
          <MobileBottomNav
            currentRoute={currentRoute}
            setCurrentRoute={navigateTo}
            isDrawerOpen={isMobileDrawerOpen}
            onOpenDrawer={() => setIsMobileDrawerOpen(true)}
          />
        </div>
      )}
    </div>
  );
}
