import React, { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { AlertOctagon, ClipboardList, FileBadge, LayoutDashboard, MoreHorizontal, Truck } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OfflineSyncProvider } from './context/OfflineSyncContext';
import { PrintProvider } from './context/PrintContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import type { NavigationTab } from './components/Sidebar';
import { OfflineBanner } from './components/OfflineBanner';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { ServiceAlertFloatingBanner } from './components/ServiceAlertCenter';
import { AuthModal } from './components/AuthModal';
import { QuickIncidentModal } from './components/QuickIncidentModal';
import { FontSettingsModal, type AppTheme } from './components/FontSettingsModal';
import { CommandSearchModal } from './components/CommandSearchModal';
import { SiteSwitcherModal } from './components/SiteSwitcherModal';
import { LocalAccessScreen } from './components/LocalAccessScreen';

// Views
import type { PersonnelSubTab } from './components/views/UserProfileView';

const DashboardView = lazy(() =>
  import('./components/views/DashboardView').then((module) => ({ default: module.DashboardView }))
);
const AssetsView = lazy(() =>
  import('./components/views/AssetsView').then((module) => ({ default: module.AssetsView }))
);
const WorkOrdersView = lazy(() =>
  import('./components/views/WorkOrdersView').then((module) => ({ default: module.WorkOrdersView }))
);
const PreventiveView = lazy(() =>
  import('./components/views/PreventiveView').then((module) => ({ default: module.PreventiveView }))
);
const FuelAndLogsView = lazy(() =>
  import('./components/views/FuelAndLogsView').then((module) => ({ default: module.FuelAndLogsView }))
);
const ReportsView = lazy(() =>
  import('./components/views/ReportsView').then((module) => ({ default: module.ReportsView }))
);
const SparePartsView = lazy(() =>
  import('./components/views/SparePartsView').then((module) => ({ default: module.SparePartsView }))
);
const IncidentsView = lazy(() =>
  import('./components/views/IncidentsView').then((module) => ({ default: module.IncidentsView }))
);
const AnalyticsView = lazy(() =>
  import('./components/views/AnalyticsView').then((module) => ({ default: module.AnalyticsView }))
);
const DownloadHubView = lazy(() =>
  import('./components/views/DownloadHubView').then((module) => ({ default: module.DownloadHubView }))
);
const FleetRecordsView = lazy(() =>
  import('./components/views/FleetRecordsView').then((module) => ({ default: module.FleetRecordsView }))
);
const AssistantView = lazy(() =>
  import('./components/views/AssistantView').then((module) => ({ default: module.AssistantView }))
);
const UserProfileView = lazy(() =>
  import('./components/views/UserProfileView').then((module) => ({ default: module.UserProfileView }))
);

function AppContent() {
  const { authReady, isLocallyAuthenticated, localAccessConfigured } = useAuth();
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('omk_theme');
    return saved === 'light' || saved === 'ocean' || saved === 'forest' || saved === 'sand' || saved === 'contrast'
      ? saved
      : 'dark';
  });
  const [assetSearchPrefill, setAssetSearchPrefill] = useState<string>('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isQuickIncidentOpen, setIsQuickIncidentOpen] = useState(false);
  const [isFontSettingsOpen, setIsFontSettingsOpen] = useState(false);
  const [isCommandSearchOpen, setIsCommandSearchOpen] = useState(false);
  const [isSiteSwitcherOpen, setIsSiteSwitcherOpen] = useState(false);
  const [profileSubTab, setProfileSubTab] = useState<PersonnelSubTab>('personnel');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme !== 'light');
    localStorage.setItem('omk_theme', theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        'content',
        {
          dark: '#090d16',
          light: '#f1f5f9',
          ocean: '#071521',
          forest: '#0b1714',
          sand: '#1b1511',
          contrast: '#000000',
        }[theme]
      );
  }, [theme]);

  const handleNavigate = (tab: NavigationTab, assetQuery?: string) => {
    if (tab === 'assets') {
      setAssetSearchPrefill(assetQuery || '');
    } else if (assetQuery === undefined) {
      setAssetSearchPrefill('');
    }
    if (tab === 'profile') {
      setProfileSubTab('personnel');
    }
    setCurrentTab(tab);
  };

  const nativeBackAction = useRef<() => void>(() => {});
  nativeBackAction.current = () => {
    if (isFontSettingsOpen) {
      setIsFontSettingsOpen(false);
    } else if (isQuickIncidentOpen) {
      setIsQuickIncidentOpen(false);
    } else if (isAuthModalOpen) {
      setIsAuthModalOpen(false);
    } else if (isSiteSwitcherOpen) {
      setIsSiteSwitcherOpen(false);
    } else if (isCommandSearchOpen) {
      setIsCommandSearchOpen(false);
    } else if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
    } else if (currentTab !== 'dashboard') {
      handleNavigate('dashboard');
    } else {
      void CapacitorApp.minimizeApp();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandSearchOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')
      ) {
        e.preventDefault();
        setIsCommandSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let listener: PluginListenerHandle | undefined;

    CapacitorApp.addListener('backButton', () => nativeBackAction.current())
      .then((registeredListener) => {
        if (active) {
          listener = registeredListener;
        } else {
          void registeredListener.remove();
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to register Android back-button handler:', error);
      });

    return () => {
      active = false;
      void listener?.remove();
    };
  }, []);

  if (!authReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0b0f17] text-sm text-slate-400">
        در حال آماده‌سازی دسترسی محلی…
      </div>
    );
  }

  if (!isLocallyAuthenticated) {
    return <LocalAccessScreen hasLocalAccess={localAccessConfigured} />;
  }

  return (
    <div className="app-shell flex h-dvh min-h-[100svh] flex-col overflow-hidden bg-[#0b0f17] text-slate-100 selection:bg-amber-500/30 selection:text-amber-100 print:block print:h-auto print:min-h-0 print:bg-white print:text-slate-900">
          {/* Top Navbar */}
          <Navbar
            onOpenDownloadHub={() => handleNavigate('downloads')}
            onOpenQuickIncident={() => setIsQuickIncidentOpen(true)}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onNavigateToProfile={() => {
              setProfileSubTab('profile');
              setCurrentTab('profile');
            }}
            onOpenFontSettings={() => setIsFontSettingsOpen(true)}
            isLightTheme={theme === 'light'}
            onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
            onOpenCommandSearch={() => setIsCommandSearchOpen(true)}
            onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
            onOpenSiteSwitcher={() => setIsSiteSwitcherOpen(true)}
          />

          {/* Main Layout */}
          <div className="app-layout flex min-h-0 flex-1 overflow-hidden print:block print:overflow-visible print:h-auto">
            {/* Sidebar */}
            <Sidebar
              currentTab={currentTab}
              onSelectTab={(tab) => handleNavigate(tab)}
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              isMobileOpen={isMobileMenuOpen}
              onCloseMobile={() => setIsMobileMenuOpen(false)}
              onOpenSiteSwitcher={() => setIsSiteSwitcherOpen(true)}
              onOpenFontSettings={() => setIsFontSettingsOpen(true)}
              isLightTheme={theme === 'light'}
              onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
            />

            {/* Content View Area */}
            <main className="min-h-0 min-w-0 w-full max-w-[1600px] flex-1 overflow-x-hidden overflow-y-auto p-3 pb-24 sm:p-6 lg:p-8 lg:pb-8 print:overflow-visible print:h-auto print:max-w-none print:p-0">
              <Suspense
                fallback={
                  <div
                    className="flex min-h-[50vh] items-center justify-center text-sm text-slate-400"
                    role="status"
                    aria-live="polite"
                  >
                    در حال بارگذاری...
                  </div>
                }
              >
                {currentTab === 'dashboard' && (
                  <DashboardView
                    onNavigate={handleNavigate}
                    onOpenQuickIncident={() => setIsQuickIncidentOpen(true)}
                    onOpenDownloadHub={() => handleNavigate('downloads')}
                    onOpenSiteSwitcher={() => setIsSiteSwitcherOpen(true)}
                  />
                )}

                {currentTab === 'assets' && (
                  <AssetsView
                    initialSearch={assetSearchPrefill}
                    onClearInitialSearch={() => setAssetSearchPrefill('')}
                  />
                )}

                {currentTab === 'workorders' && <WorkOrdersView />}

                {currentTab === 'preventive' && <PreventiveView />}

                {currentTab === 'fuel_logs' && <FuelAndLogsView />}

                {currentTab === 'reports' && <ReportsView />}

                {currentTab === 'spareparts' && <SparePartsView />}

                {currentTab === 'incidents' && (
                  <IncidentsView onOpenQuickIncident={() => setIsQuickIncidentOpen(true)} />
                )}

                {currentTab === 'analytics' && <AnalyticsView />}

                {currentTab === 'downloads' && <DownloadHubView />}

                {currentTab === 'fleet_records' && <FleetRecordsView />}

                {currentTab === 'assistant' && <AssistantView />}

                {currentTab === 'profile' && (
                  <UserProfileView
                    onOpenAuthModal={() => setIsAuthModalOpen(true)}
                    initialSubTab={profileSubTab}
                  />
                )}
              </Suspense>
            </main>
          </div>

            <nav
              aria-label="ناوبری سریع موبایل"
              className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#0e131d]/95 px-1 pt-1 backdrop-blur-lg pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
            >
              <div className="mx-auto flex h-16 max-w-lg items-stretch justify-around">
                {[
                  { id: 'dashboard' as const, label: 'خانه', icon: LayoutDashboard },
                  { id: 'assets' as const, label: 'ماشین‌آلات', icon: Truck },
                  { id: 'fleet_records' as const, label: 'اسناد', icon: FileBadge },
                  { id: 'workorders' as const, label: 'دستورکار', icon: ClipboardList },
                  { id: 'incidents' as const, label: 'خرابی‌ها', icon: AlertOctagon },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => {
                        handleNavigate(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium transition ${
                        isActive ? 'text-amber-400' : 'text-slate-400'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-expanded={isMobileMenuOpen}
                  onClick={() => setIsMobileMenuOpen((open) => !open)}
                  className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium transition ${
                    isMobileMenuOpen ? 'text-amber-400' : 'text-slate-400'
                  }`}
                >
                  <MoreHorizontal className="h-5 w-5" />
                  <span>بیشتر</span>
                </button>
              </div>
            </nav>

            {/* Floating Offline Notification */}
            <OfflineBanner />

            {/* Live Service Due Alerts */}
            <ServiceAlertFloatingBanner onNavigate={(tab) => handleNavigate(tab)} />

            {/* Global Print Preview & Settings Modal */}
            <PrintPreviewModal />

            {/* Global Modals */}
            <CommandSearchModal
              isOpen={isCommandSearchOpen}
              onClose={() => setIsCommandSearchOpen(false)}
              onNavigate={handleNavigate}
              onOpenQuickIncident={() => setIsQuickIncidentOpen(true)}
              onOpenFontSettings={() => setIsFontSettingsOpen(true)}
            />

            <SiteSwitcherModal
              isOpen={isSiteSwitcherOpen}
              onClose={() => setIsSiteSwitcherOpen(false)}
            />

            <AuthModal
              isOpen={isAuthModalOpen}
              onClose={() => setIsAuthModalOpen(false)}
            />

            <QuickIncidentModal
              isOpen={isQuickIncidentOpen}
              onClose={() => setIsQuickIncidentOpen(false)}
            />

            <FontSettingsModal
              isOpen={isFontSettingsOpen}
              onClose={() => setIsFontSettingsOpen(false)}
              selectedTheme={theme}
              onThemeChange={setTheme}
            />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <OfflineSyncProvider>
        <PrintProvider>
          <AppContent />
        </PrintProvider>
      </OfflineSyncProvider>
    </AuthProvider>
  );
}
