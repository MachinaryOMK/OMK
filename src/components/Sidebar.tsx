import React from 'react';
import {
  LayoutDashboard,
  Truck,
  ClipboardList,
  CalendarCheck2,
  Package,
  AlertOctagon,
  BarChart3,
  DownloadCloud,
  UserCheck,
  ChevronLeft,
  FileSpreadsheet,
  Fuel,
  X,
  Type,
  Sun,
  Moon,
  FileBadge,
  Sparkles
} from 'lucide-react';
import { useOfflineSync } from '../context/OfflineSyncContext';
import { evaluateSitePMPlan } from '../utils/pmStatus';

export type NavigationTab =
  | 'dashboard'
  | 'assets'
  | 'workorders'
  | 'preventive'
  | 'fuel_logs'
  | 'reports'
  | 'spareparts'
  | 'incidents'
  | 'analytics'
  | 'downloads'
  | 'fleet_records'
  | 'assistant'
  | 'profile';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenSiteSwitcher?: () => void;
  onOpenFontSettings: () => void;
  isLightTheme: boolean;
  onToggleTheme: () => void;
}

interface NavGroup {
  title: string;
  items: {
    id: NavigationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge: string | number | null;
    badgeTone?: 'amber' | 'red' | 'teal' | 'slate';
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  onOpenSiteSwitcher,
  onOpenFontSettings,
  isLightTheme,
  onToggleTheme
}) => {
  const {
    assets,
    workOrders,
    preventiveTasks,
    sitePMPlans,
    spareParts,
    incidents,
    activeWorkshop,
    activeProject
  } = useOfflineSync();

  const breakdownAssetsCount = assets.filter(
    (a) => a.status === 'breakdown' || a.status === 'maintenance'
  ).length;
  const activeWorkOrdersCount = workOrders.filter(
    (w) => w.status === 'in_progress' || w.status === 'pending'
  ).length;
  const siteOverdueCount = sitePMPlans.filter((plan) => {
    const asset = assets.find((a) => a.code === plan.equipmentId || a.id === plan.equipmentId);
    return evaluateSitePMPlan(plan, asset).state === 'overdue';
  }).length;
  const overdueTasksCount =
    preventiveTasks.filter((t) => t.status === 'overdue').length + siteOverdueCount;
  const lowStockPartsCount = spareParts.filter(
    (p) => p.stockQuantity <= p.minReorderPoint
  ).length;
  const pendingIncidentsCount = incidents.filter((i) => i.status === 'pending').length;

  const navGroups: NavGroup[] = [
    {
      title: 'ناوگان و عملیات روزانه',
      items: [
        {
          id: 'dashboard',
          label: 'داشبورد مانیتورینگ',
          icon: LayoutDashboard,
          badge: null
        },
        {
          id: 'assets',
          label: 'شناسنامه تجهیزات',
          icon: Truck,
          badge: breakdownAssetsCount > 0 ? breakdownAssetsCount : null,
          badgeTone: 'red'
        },
        {
          id: 'fleet_records',
          label: 'اسناد، بیمه و تحویل',
          icon: FileBadge,
          badge: null
        },
        {
          id: 'fuel_logs',
          label: 'سوخت و کارکرد روزانه',
          icon: Fuel,
          badge: null
        }
      ]
    },
    {
      title: 'نگهداری، تعمیرات و انبار',
      items: [
        {
          id: 'workorders',
          label: 'دستور کارهای نت (WO)',
          icon: ClipboardList,
          badge: activeWorkOrdersCount > 0 ? activeWorkOrdersCount : null,
          badgeTone: 'amber'
        },
        {
          id: 'preventive',
          label: 'سرویس پیشگیرانه (PM)',
          icon: CalendarCheck2,
          badge: overdueTasksCount > 0 ? overdueTasksCount : null,
          badgeTone: 'amber'
        },
        {
          id: 'incidents',
          label: 'گزارش خرابی اپراتور',
          icon: AlertOctagon,
          badge: pendingIncidentsCount > 0 ? pendingIncidentsCount : null,
          badgeTone: 'red'
        },
        {
          id: 'assistant',
          label: 'دستیار آفلاین CMMS',
          icon: Sparkles,
          badge: null
        },
        {
          id: 'spareparts',
          label: 'انبار قطعات یدکی',
          icon: Package,
          badge: lowStockPartsCount > 0 ? lowStockPartsCount : null,
          badgeTone: 'red'
        }
      ]
    },
    {
      title: 'گزارش، تحلیل و سیستم',
      items: [
        {
          id: 'reports',
          label: 'گزارش‌گیری و پرینت‌ها',
          icon: FileSpreadsheet,
          badge: null
        },
        {
          id: 'analytics',
          label: 'تحلیل شاخص‌ها و هزینه',
          icon: BarChart3,
          badge: null
        },
        {
          id: 'downloads',
          label: 'نصب دسکتاپ و موبایل',
          icon: DownloadCloud,
          badge: null
        },
        {
          id: 'profile',
          label: 'پرسنل، حضور و غیاب',
          icon: UserCheck,
          badge: null
        }
      ]
    }
  ];

  const getBadgeStyle = (tone?: 'amber' | 'red' | 'teal' | 'slate') => {
    switch (tone) {
      case 'red':
        return 'bg-red-500/15 text-red-300 border-red-500/25';
      case 'amber':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/25';
      case 'teal':
        return 'bg-teal-500/15 text-teal-300 border-teal-500/25';
      default:
        return 'bg-white/[0.06] text-slate-300 border-white/[0.08]';
    }
  };

  const handleSelect = (tab: NavigationTab) => {
    onSelectTab(tab);
    if (onCloseMobile) onCloseMobile();
  };

  const sidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#0e131d] border-l border-white/[0.08] select-none">
      {/* Mobile Drawer Header */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
        <span className="font-bold text-sm text-white">منوی سامانه OMK.CMMS</span>
        <button
          onClick={onCloseMobile}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
          aria-label="بستن منو"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation groups */}
      <div className="flex-1 py-4 px-2.5 space-y-5 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 tracking-wide">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/12 text-amber-300 font-semibold'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                  }`}
                  title={collapsed ? item.label : undefined}
                >
                  {isActive && (
                    <span className="absolute right-0 top-2 bottom-2 w-[3px] rounded-l-full bg-amber-400" />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  {!collapsed && (
                    <div className="flex-1 flex items-center justify-between text-right overflow-hidden">
                      <span className="truncate">{item.label}</span>
                      {item.badge !== null && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border tabular-nums ${getBadgeStyle(
                            item.badgeTone
                          )}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Clean Footer */}
      {!collapsed && (
        <div className="px-4 py-3 border-t border-white/[0.07] bg-[#0b0f17]/70 text-[11px] text-slate-400">
          <div className="flex items-center justify-between">
            <span className="text-slate-200 font-bold">OMK.CMMS</span>
            <span className="text-teal-400 font-medium tabular-nums">{assets.length} دستگاه</span>
          </div>
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onOpenSiteSwitcher?.();
            }}
            className="w-full text-right mt-1 group cursor-pointer"
            title="تغییر کارگاه و پروژه فعال"
          >
            <p className="text-[11px] text-amber-400 group-hover:text-amber-300 truncate transition">
              {activeWorkshop}
            </p>
            <p className="text-[10px] text-slate-500 truncate">{activeProject}</p>
          </button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onOpenFontSettings();
              }}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.08]"
            >
              <Type className="h-3.5 w-3.5 text-teal-400" />
              فونت
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.08]"
              aria-label={`تغییر به پوسته ${isLightTheme ? 'تیره' : 'روشن'}`}
            >
              {isLightTheme ? (
                <Moon className="h-3.5 w-3.5 text-indigo-400" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              )}
              {isLightTheme ? 'پوسته تیره' : 'پوسته روشن'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block relative shrink-0 transition-all duration-200 print:hidden ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <button
          onClick={onToggleCollapse}
          className="absolute -left-3 top-5 z-20 flex items-center justify-center w-6 h-6 rounded-full bg-[#171f2e] hover:bg-[#1f293d] text-slate-300 border border-white/10 shadow-md transition cursor-pointer"
          title={isCollapsed ? 'باز کردن منو' : 'بستن منو'}
        >
          <ChevronLeft
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isCollapsed ? 'rotate-180' : ''
            }`}
          />
        </button>
        {sidebarContent(isCollapsed)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm animate-fade-in print:hidden"
          onClick={onCloseMobile}
        >
          <div className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent(false)}
          </div>
        </div>
      )}
    </>
  );
};
