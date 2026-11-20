import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { OfflineSyncProvider } from './context/OfflineSyncContext';
import { PrintProvider } from './context/PrintContext';
import { Navbar } from './components/Navbar';
import { Sidebar, NavigationTab } from './components/Sidebar';
import { OfflineBanner } from './components/OfflineBanner';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { ServiceAlertFloatingBanner } from './components/ServiceAlertCenter';
import { AuthModal } from './components/AuthModal';
import { QuickIncidentModal } from './components/QuickIncidentModal';
import { FontSettingsModal } from './components/FontSettingsModal';
import { CommandSearchModal } from './components/CommandSearchModal';
import { SiteSwitcherModal } from './components/SiteSwitcherModal';

// Views
import { DashboardView } from './components/views/DashboardView';
import { AssetsView } from './components/views/AssetsView';
import { WorkOrdersView } from './components/views/WorkOrdersView';
import { PreventiveView } from './components/views/PreventiveView';
import { FuelAndLogsView } from './components/views/FuelAndLogsView';
import { ReportsView } from './components/views/ReportsView';
import { SparePartsView } from './components/views/SparePartsView';
import { IncidentsView } from './components/views/IncidentsView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { DownloadHubView } from './components/views/DownloadHubView';
import { UserProfileView, PersonnelSubTab } from './components/views/UserProfileView';

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [assetSearchPrefill, setAssetSearchPrefill] = useState<string>('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isQuickIncidentOpen, setIsQuickIncidentOpen] = useState(false);
  const [isFontSettingsOpen, setIsFontSettingsOpen] = useState(false);
  const [isCommandSearchOpen, setIsCommandSearchOpen] = useState(false);
  const [isSiteSwitcherOpen, setIsSiteSwitcherOpen] = useState(false);
  const [profileSubTab, setProfileSubTab] = useState<PersonnelSubTab>('personnel');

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

  return (
    <AuthProvider>
      <OfflineSyncProvider>
        <PrintProvider>
          <div className="app-shell flex flex-col min-h-screen bg-[#0b0f17] text-slate-100 font-sans selection:bg-amber-500/30 selection:text-amber-100 print:block print:min-h-0 print:bg-white print:text-slate-900">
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
            onOpenCommandSearch={() => setIsCommandSearchOpen(true)}
            onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
            onOpenSiteSwitcher={() => setIsSiteSwitcherOpen(true)}
          />

          {/* Main Layout */}
          <div className="app-layout flex-1 flex overflow-hidden print:block print:overflow-visible print:h-auto">
            {/* Sidebar */}
            <Sidebar
              currentTab={currentTab}
              onSelectTab={(tab) => handleNavigate(tab)}
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              isMobileOpen={isMobileMenuOpen}
              onCloseMobile={() => setIsMobileMenuOpen(false)}
              onOpenSiteSwitcher={() => setIsSiteSwitcherOpen(true)}
            />

            {/* Content View Area */}
            <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto print:overflow-visible print:h-auto print:max-w-none print:p-0">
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

              {currentTab === 'profile' && (
                <UserProfileView
                  onOpenAuthModal={() => setIsAuthModalOpen(true)}
                  initialSubTab={profileSubTab}
                />
              )}
            </main>
          </div>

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
            />
          </div>
        </PrintProvider>
      </OfflineSyncProvider>
    </AuthProvider>
  );
}
