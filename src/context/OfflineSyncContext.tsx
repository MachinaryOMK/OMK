import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  MachineryAsset,
  WorkOrder,
  PreventiveTask,
  SparePart,
  IncidentReport,
  SyncAction,
  OrderStatus,
  AssetStatus,
  SiteServicePlan,
  FuelRecord,
  DailyMeterLog,
  UsedPart,
  AttendanceRecord,
  LeaveRequest,
  LeaveRequestStatus
} from '../types';
import {
  initialAssets,
  initialWorkOrders,
  initialPreventiveTasks,
  initialSpareParts,
  initialIncidents,
  initialUsers
} from '../data/initialData';
import { rawSitePMPlans, rawSiteFuelRecords } from '../data/siteFleetData';
import { getTodayISODate, shiftISODate, enumerateISODates } from '../utils/dateUtils';
import {
  saveSnapshotToIndexedDB,
  loadSnapshotFromIndexedDB,
  requestPersistentStorage
} from '../utils/offlineStorage';
import { db } from '../firebase';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { queryOnlineMachineSpecs } from '../data/earthmovingDatabase';

interface OfflineSyncContextType {
  isOnline: boolean;
  isBrowserOnline: boolean;
  isManualOffline: boolean;
  setManualOffline: (offline: boolean) => void;
  isSyncing: boolean;
  lastSyncTime: string | null;
  syncQueue: SyncAction[];
  
  // Data entities
  assets: MachineryAsset[];
  workOrders: WorkOrder[];
  preventiveTasks: PreventiveTask[];
  sitePMPlans: SiteServicePlan[];
  spareParts: SparePart[];
  incidents: IncidentReport[];
  fuelRecords: FuelRecord[];
  dailyLogs: DailyMeterLog[];

  // Entity actions
  addAsset: (asset: Omit<MachineryAsset, 'id'>) => void;
  updateAsset: (id: string, patch: Partial<MachineryAsset>) => void;
  deleteAsset: (id: string) => void;
  logAssetHours: (id: string, newHours: number) => void;
  transferAssetsSite: (assetIds: string[], workshopLocation: string, projectName?: string) => void;
  syncAllFleetSpecsFromCatalog: (overwriteManual?: boolean) => number;

  // Workshop & Project site management
  activeWorkshop: string;
  activeProject: string;
  availableWorkshops: string[];
  availableProjects: string[];
  setActiveSite: (workshop: string, project: string, applyToAssetIds?: string[]) => void;

  addWorkOrder: (wo: Omit<WorkOrder, 'id' | 'orderNumber' | 'createdAt'>) => void;
  updateWorkOrder: (id: string, patch: Partial<WorkOrder>) => void;
  deleteWorkOrder: (id: string) => void;
  updateWorkOrderStatus: (id: string, status: OrderStatus, notes?: string, downtimeMinutes?: number) => void;
  bulkUpdateWorkOrderStatus: (ids: string[], status: OrderStatus) => void;
  addPartsToWorkOrder: (woId: string, partId: string, quantity: number) => boolean;

  updateChecklistItem: (taskId: string, itemId: string, status: 'pass' | 'fail' | 'warn') => void;
  addPreventiveTask: (task: Omit<PreventiveTask, 'id' | 'taskCode'>) => void;
  updatePreventiveTask: (id: string, patch: Partial<PreventiveTask>) => void;
  deletePreventiveTask: (id: string) => void;

  recordSitePMService: (params: {
    planId: string;
    assetId: string;
    newMeter: number;
    date: string;
    technician: string;
    notes?: string;
    parts?: { partId: string; quantity: number }[];
  }) => void;
  addSitePMPlan: (plan: Omit<SiteServicePlan, 'id'>) => void;
  updateSitePMPlan: (id: string, patch: Partial<SiteServicePlan>) => void;
  deleteSitePMPlan: (id: string) => void;

  addFuelRecord: (record: Omit<FuelRecord, 'id'>) => void;
  updateFuelRecord: (id: string, patch: Partial<FuelRecord>) => void;
  deleteFuelRecord: (id: string) => void;

  addDailyLog: (log: Omit<DailyMeterLog, 'id'>) => void;
  updateDailyLog: (id: string, patch: Partial<DailyMeterLog>) => void;
  deleteDailyLog: (id: string) => void;

  // Personnel Attendance & Leave
  attendanceRecords: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  upsertAttendanceRecord: (record: Omit<AttendanceRecord, 'id' | 'recordedAt'>) => void;
  bulkMarkAttendance: (
    date: string,
    records: Array<Omit<AttendanceRecord, 'id' | 'date' | 'recordedAt'>>
  ) => void;
  deleteAttendanceRecord: (id: string) => void;
  addLeaveRequest: (
    req: Omit<LeaveRequest, 'id' | 'requestNumber' | 'createdAt' | 'status'>
  ) => void;
  updateLeaveRequestStatus: (
    id: string,
    status: LeaveRequestStatus,
    approvedBy?: string
  ) => void;
  deleteLeaveRequest: (id: string) => void;

  updateSparePartStock: (id: string, quantityDelta: number, reason: string) => void;
  addSparePart: (part: Omit<SparePart, 'id'>) => void;
  updateSparePart: (id: string, patch: Partial<SparePart>) => void;
  deleteSparePart: (id: string) => void;

  submitIncident: (incident: Omit<IncidentReport, 'id' | 'reportNumber' | 'reportedAt' | 'status'>) => void;
  updateIncident: (id: string, patch: Partial<IncidentReport>) => void;
  deleteIncident: (id: string) => void;
  convertIncidentToWorkOrder: (incidentId: string, assignedToName: string) => void;

  // Sync controls
  triggerSync: () => Promise<{ success: boolean; syncedCount: number }>;
  clearSyncQueue: () => void;
  exportDatabaseJSON: () => void;
  importDatabaseJSON: (jsonString: string) => boolean;
  resetToDefaultData: () => void;
}

const OfflineSyncContext = createContext<OfflineSyncContextType | undefined>(undefined);

const LEGACY_DEMO_ASSET_IDS = new Set([
  'ast-exc-pc220',
  'ast-ldr-cat966',
  'ast-blz-d155',
  'ast-grd-gd661',
  'ast-1',
  'ast-2',
  'ast-3',
  'ast-4',
  'ast-5',
  'ast-6',
]);

const FLEET_MIGRATION_KEY = 'omk_clickup_fleet_v2';

const buildInitialAttendance = (): AttendanceRecord[] => {
  const today = getTodayISODate();
  return initialUsers.map((u, idx) => ({
    id: `att-seed-${u.id}-${today}`,
    personnelId: u.id,
    personnelName: u.fullName,
    personnelCode: u.personnelCode,
    role: u.role,
    workshopLocation: u.workshopLocation || 'کارگاه عملیاتی چابهار',
    date: today,
    status: idx === 4 ? 'mission' : 'present',
    checkIn: '07:00',
    checkOut: idx === 1 ? '17:30' : '16:00',
    overtimeHours: idx === 1 ? 1.5 : 0,
    note: idx === 4 ? 'اعزام به سایت اسکله شهید بهشتی' : 'حضور کامل در شیفت کاری',
    recordedAt: '07:15'
  }));
};

const buildInitialLeaves = (): LeaveRequest[] => {
  const today = getTodayISODate();
  const nextWeekStart = shiftISODate(today, 3);
  const nextWeekEnd = shiftISODate(today, 4);
  const lastWeekStart = shiftISODate(today, -6);
  const lastWeekEnd = shiftISODate(today, -5);
  return [
    {
      id: 'lv-seed-1',
      requestNumber: 'LV-1405-01',
      personnelId: 'u-4',
      personnelName: 'حسن کریمی',
      personnelCode: 'OMK-104',
      role: 'تکنسین فنی نت',
      workshopLocation: 'کارگاه عملیاتی چابهار',
      leaveType: 'annual',
      startDate: nextWeekStart,
      endDate: nextWeekEnd,
      daysCount: 2,
      status: 'pending',
      reason: 'امور شخصی و خانوادگی پس از اتمام سرویس دوره ۵۰۰ ساعته',
      createdAt: new Date().toLocaleDateString('fa-IR')
    },
    {
      id: 'lv-seed-2',
      requestNumber: 'LV-1405-02',
      personnelId: 'u-3',
      personnelName: 'سعید مرادی',
      personnelCode: 'OMK-103',
      role: 'سرپرست برق و کنترل',
      workshopLocation: 'کارگاه بندر شهید بهشتی چابهار',
      leaveType: 'mission',
      startDate: lastWeekStart,
      endDate: lastWeekEnd,
      daysCount: 2,
      status: 'approved',
      reason: 'بازدید فنی و کالیبراسیون تابلو برق دیزل ژنراتور سایت بندر',
      approvedBy: 'مهندس مهدی کمالی',
      createdAt: new Date().toLocaleDateString('fa-IR')
    }
  ];
};

const upgradeStaleFleetSpecs = (list: MachineryAsset[]): MachineryAsset[] => {
  const todayFa = new Date().toLocaleDateString('fa-IR');
  return list.map((a) => {
    const src = a.serviceSpecs?.specsSource || '';
    const isPC220 =
      (a.model || '').toLowerCase().includes('pc220') ||
      (a.name || '').toLowerCase().includes('pc220');
    const isStaleFallback =
      !isPC220 &&
      (!a.serviceSpecs ||
        src.includes('PC220-7') ||
        src.includes('پایگاه فنی اینترنتی کوماتسو'));
    if (!isStaleFallback) return a;
    const matched = queryOnlineMachineSpecs(
      `${a.code} ${a.model || ''}`,
      `${a.name} ${a.manufacturer || ''}`
    );
    if (!matched) return a;
    return {
      ...a,
      serviceSpecs: {
        ...matched.specs,
        customSpecs: a.serviceSpecs?.customSpecs || matched.specs.customSpecs || [],
        lastSpecsUpdatedAt: todayFa
      }
    };
  });
};

export const OfflineSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const needsFleetMigration =
    typeof localStorage !== 'undefined' && !localStorage.getItem(FLEET_MIGRATION_KEY);

  useEffect(() => {
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(FLEET_MIGRATION_KEY)) {
      localStorage.setItem(FLEET_MIGRATION_KEY, '1');
    }
  }, []);

  // Connectivity status (combines real browser network + manual field offline toggle)
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [isManualOffline, setIsManualOfflineState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('omk_manual_offline') === '1';
    } catch {
      return false;
    }
  });
  const isOnline = isBrowserOnline && !isManualOffline;

  const setManualOffline = useCallback((offline: boolean) => {
    setIsManualOfflineState(offline);
    try {
      localStorage.setItem('omk_manual_offline', offline ? '1' : '0');
    } catch {
      // Ignore
    }
  }, []);

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(() => {
    return localStorage.getItem('aranet_last_sync_time') || 'لحظاتی پیش';
  });

  const [activeWorkshop, setActiveWorkshop] = useState<string>(() => {
    return localStorage.getItem('omk_active_workshop') || 'کارگاه عملیاتی چابهار';
  });

  const [activeProject, setActiveProject] = useState<string>(() => {
    return localStorage.getItem('omk_active_project') || 'پروژه راهسازی و زیرساخت چابهار';
  });

  const [customWorkshops, setCustomWorkshops] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('omk_custom_workshops');
      return saved
        ? JSON.parse(saved)
        : [
            'کارگاه عملیاتی چابهار',
            'کارگاه بندر شهید بهشتی چابهار',
            'کارگاه بندرعباس',
            'کارگاه مرکزی سیرجان'
          ];
    } catch {
      return ['کارگاه عملیاتی چابهار', 'کارگاه بندر شهید بهشتی چابهار'];
    }
  });

  const [customProjects, setCustomProjects] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('omk_custom_projects');
      return saved
        ? JSON.parse(saved)
        : [
            'پروژه راهسازی و زیرساخت چابهار',
            'پروژه توسعه بندر شهید بهشتی',
            'پروژه راه‌آهن چابهار - زاهدان',
            'پروژه آزادراهی و خاک‌برداری'
          ];
    } catch {
      return ['پروژه راهسازی و زیرساخت چابهار'];
    }
  });

  // Sync queue for offline buffered changes
  const [syncQueue, setSyncQueue] = useState<SyncAction[]>(() => {
    try {
      const saved = localStorage.getItem('aranet_sync_queue');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Core Data Collections
  const [assets, setAssets] = useState<MachineryAsset[]>(() => {
    try {
      const saved = localStorage.getItem('aranet_db_assets');
      if (!saved) return initialAssets;
      const parsed: MachineryAsset[] = JSON.parse(saved);
      if (!needsFleetMigration) return upgradeStaleFleetSpecs(parsed);

      const freshMap = new Map(initialAssets.map((a) => [a.id, a]));
      const customUserAssets = parsed.filter(
        (a) => !LEGACY_DEMO_ASSET_IDS.has(a.id) && !freshMap.has(a.id)
      );
      const updatedSiteAssets = initialAssets.map((seedAsset) => {
        const existing = parsed.find((p) => p.id === seedAsset.id);
        if (!existing) return seedAsset;
        // Keep user-edited hours if they differ from the old fake 3200 placeholder
        const hadPlaceholder3200 = existing.runningHours === 3200 && seedAsset.runningHours === 0;
        return {
          ...seedAsset,
          ...existing,
          name: seedAsset.name,
          manufacturer: seedAsset.manufacturer,
          runningHours: hadPlaceholder3200 ? seedAsset.runningHours : existing.runningHours,
          lastServiceHours: hadPlaceholder3200 ? seedAsset.lastServiceHours : existing.lastServiceHours,
          nextServiceHours: hadPlaceholder3200 ? seedAsset.nextServiceHours : existing.nextServiceHours,
          lastServiceDate: hadPlaceholder3200 ? seedAsset.lastServiceDate : existing.lastServiceDate,
        };
      });
      return upgradeStaleFleetSpecs([...updatedSiteAssets, ...customUserAssets]);
    } catch {
      return initialAssets;
    }
  });

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() => {
    try {
      const saved = localStorage.getItem('aranet_db_workorders');
      if (!saved) return initialWorkOrders;
      const parsed: WorkOrder[] = JSON.parse(saved);
      if (!needsFleetMigration) return parsed;
      const nonLegacy = parsed.filter((w) => !LEGACY_DEMO_ASSET_IDS.has(w.assetId));
      const existingIds = new Set(nonLegacy.map((w) => w.id));
      const newSeeds = initialWorkOrders.filter((s) => !existingIds.has(s.id));
      return [...nonLegacy, ...newSeeds];
    } catch {
      return initialWorkOrders;
    }
  });

  const [preventiveTasks, setPreventiveTasks] = useState<PreventiveTask[]>(() => {
    try {
      const saved = localStorage.getItem('aranet_db_pm_tasks');
      if (!saved) return initialPreventiveTasks;
      const parsed: PreventiveTask[] = JSON.parse(saved);
      if (!needsFleetMigration) return parsed;
      const nonLegacy = parsed.filter((t) => !LEGACY_DEMO_ASSET_IDS.has(t.assetId));
      const existingIds = new Set(nonLegacy.map((t) => t.id));
      const newSeeds = initialPreventiveTasks.filter((s) => !existingIds.has(s.id));
      return [...nonLegacy, ...newSeeds];
    } catch {
      return initialPreventiveTasks;
    }
  });

  const [spareParts, setSpareParts] = useState<SparePart[]>(() => {
    try {
      const saved = localStorage.getItem('aranet_db_spare_parts');
      if (!saved) return initialSpareParts;
      const parsed: SparePart[] = JSON.parse(saved);
      const existingIds = new Set(parsed.map((p) => p.id));
      const missingDefaults = initialSpareParts.filter((p) => !existingIds.has(p.id));
      return missingDefaults.length > 0 ? [...parsed, ...missingDefaults] : parsed;
    } catch {
      return initialSpareParts;
    }
  });

  const [incidents, setIncidents] = useState<IncidentReport[]>(() => {
    try {
      const saved = localStorage.getItem('aranet_db_incidents');
      if (!saved) return initialIncidents;
      const parsed: IncidentReport[] = JSON.parse(saved);
      if (!needsFleetMigration) return parsed;
      const nonLegacy = parsed.filter((i) => !LEGACY_DEMO_ASSET_IDS.has(i.assetId));
      const existingIds = new Set(nonLegacy.map((i) => i.id));
      const newSeeds = initialIncidents.filter((s) => !existingIds.has(s.id));
      return [...nonLegacy, ...newSeeds];
    } catch {
      return initialIncidents;
    }
  });

  const [sitePMPlans, setSitePMPlans] = useState<SiteServicePlan[]>(() => {
    try {
      const saved = localStorage.getItem('omk_db_site_pm_plans');
      return saved ? JSON.parse(saved) : rawSitePMPlans;
    } catch {
      return rawSitePMPlans;
    }
  });

  const [fuelRecords, setFuelRecords] = useState<FuelRecord[]>(() => {
    try {
      const saved = localStorage.getItem('omk_db_fuel_records');
      if (saved) return JSON.parse(saved);
      return rawSiteFuelRecords.map((r, idx) => ({
        id: `fuel-seed-${idx}`,
        equipmentId: r.equipmentId,
        date: r.date,
        liters: r.liters,
        type: r.type === 'receipt' ? 'receipt' : 'issue',
        note: r.note,
      }));
    } catch {
      return rawSiteFuelRecords.map((r, idx) => ({
        id: `fuel-seed-${idx}`,
        equipmentId: r.equipmentId,
        date: r.date,
        liters: r.liters,
        type: r.type === 'receipt' ? 'receipt' : 'issue',
        note: r.note,
      }));
    }
  });

  const [dailyLogs, setDailyLogs] = useState<DailyMeterLog[]>(() => {
    try {
      const saved = localStorage.getItem('omk_db_daily_logs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem('omk_db_attendance');
      return saved ? JSON.parse(saved) : buildInitialAttendance();
    } catch {
      return buildInitialAttendance();
    }
  });

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() => {
    try {
      const saved = localStorage.getItem('omk_db_leaves');
      return saved ? JSON.parse(saved) : buildInitialLeaves();
    } catch {
      return buildInitialLeaves();
    }
  });

  // LocalStorage Persist effects
  useEffect(() => {
    localStorage.setItem('aranet_sync_queue', JSON.stringify(syncQueue));
  }, [syncQueue]);

  useEffect(() => {
    localStorage.setItem('aranet_db_assets', JSON.stringify(assets));
  }, [assets]);

  useEffect(() => {
    localStorage.setItem('aranet_db_workorders', JSON.stringify(workOrders));
  }, [workOrders]);

  useEffect(() => {
    localStorage.setItem('aranet_db_pm_tasks', JSON.stringify(preventiveTasks));
  }, [preventiveTasks]);

  useEffect(() => {
    localStorage.setItem('aranet_db_spare_parts', JSON.stringify(spareParts));
  }, [spareParts]);

  useEffect(() => {
    localStorage.setItem('aranet_db_incidents', JSON.stringify(incidents));
  }, [incidents]);

  useEffect(() => {
    localStorage.setItem('omk_db_site_pm_plans', JSON.stringify(sitePMPlans));
  }, [sitePMPlans]);

  useEffect(() => {
    localStorage.setItem('omk_db_fuel_records', JSON.stringify(fuelRecords));
  }, [fuelRecords]);

  useEffect(() => {
    localStorage.setItem('omk_db_daily_logs', JSON.stringify(dailyLogs));
  }, [dailyLogs]);

  useEffect(() => {
    localStorage.setItem('omk_db_attendance', JSON.stringify(attendanceRecords));
  }, [attendanceRecords]);

  useEffect(() => {
    localStorage.setItem('omk_db_leaves', JSON.stringify(leaveRequests));
  }, [leaveRequests]);

  useEffect(() => {
    localStorage.setItem('omk_active_workshop', activeWorkshop);
  }, [activeWorkshop]);

  useEffect(() => {
    localStorage.setItem('omk_active_project', activeProject);
  }, [activeProject]);

  useEffect(() => {
    localStorage.setItem('omk_custom_workshops', JSON.stringify(customWorkshops));
  }, [customWorkshops]);

  useEffect(() => {
    localStorage.setItem('omk_custom_projects', JSON.stringify(customProjects));
  }, [customProjects]);

  // Request persistent storage & restore from IndexedDB snapshot if localStorage was wiped
  useEffect(() => {
    requestPersistentStorage().catch(() => {});

    const hasAssetsInLS = Boolean(localStorage.getItem('aranet_db_assets'));
    if (!hasAssetsInLS) {
      loadSnapshotFromIndexedDB<Record<string, unknown>>('omk_full_snapshot').then((snap) => {
        if (!snap) return;
        if (Array.isArray(snap.assets)) setAssets(snap.assets as MachineryAsset[]);
        if (Array.isArray(snap.workOrders)) setWorkOrders(snap.workOrders as WorkOrder[]);
        if (Array.isArray(snap.preventiveTasks)) setPreventiveTasks(snap.preventiveTasks as PreventiveTask[]);
        if (Array.isArray(snap.sitePMPlans)) setSitePMPlans(snap.sitePMPlans as SiteServicePlan[]);
        if (Array.isArray(snap.spareParts)) setSpareParts(snap.spareParts as SparePart[]);
        if (Array.isArray(snap.incidents)) setIncidents(snap.incidents as IncidentReport[]);
        if (Array.isArray(snap.fuelRecords)) setFuelRecords(snap.fuelRecords as FuelRecord[]);
        if (Array.isArray(snap.dailyLogs)) setDailyLogs(snap.dailyLogs as DailyMeterLog[]);
        if (Array.isArray(snap.attendanceRecords)) setAttendanceRecords(snap.attendanceRecords as AttendanceRecord[]);
        if (Array.isArray(snap.leaveRequests)) setLeaveRequests(snap.leaveRequests as LeaveRequest[]);
        if (Array.isArray(snap.syncQueue)) setSyncQueue(snap.syncQueue as SyncAction[]);
      });
    }
  }, []);

  // IndexedDB full mirror persistence for zero-loss offline reliability
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveSnapshotToIndexedDB('omk_full_snapshot', {
        assets,
        workOrders,
        preventiveTasks,
        sitePMPlans,
        spareParts,
        incidents,
        fuelRecords,
        dailyLogs,
        attendanceRecords,
        leaveRequests,
        syncQueue
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    assets,
    workOrders,
    preventiveTasks,
    sitePMPlans,
    spareParts,
    incidents,
    fuelRecords,
    dailyLogs,
    attendanceRecords,
    leaveRequests,
    syncQueue
  ]);

  // Queue helper
  const enqueueAction = useCallback((entity: SyncAction['entity'], actionType: SyncAction['actionType'], description: string, data: unknown) => {
    const action: SyncAction = {
      id: 'sync-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toLocaleTimeString('fa-IR'),
      actionType,
      entity,
      description,
      data
    };
    setSyncQueue((prev) => [...prev, action]);
  }, []);

  // Safe Sync execution (preserves queue when offline!)
  const triggerSync = useCallback(async () => {
    const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (isSyncing || isManualOffline || !browserOnline) {
      return { success: false, syncedCount: 0 };
    }
    if (syncQueue.length === 0) {
      const nowStr = new Date().toLocaleTimeString('fa-IR') + ' - ' + new Date().toLocaleDateString('fa-IR');
      setLastSyncTime(nowStr);
      localStorage.setItem('aranet_last_sync_time', nowStr);
      return { success: true, syncedCount: 0 };
    }

    setIsSyncing(true);
    let syncedCount = 0;
    const failedItems: SyncAction[] = [];

    for (const item of syncQueue) {
      try {
        if (item.entity === 'asset') {
          const assetData = item.data as MachineryAsset;
          if (item.actionType === 'delete') {
            await deleteDoc(doc(db, 'assets', (item.data as { id: string }).id));
          } else {
            const assetToSave = assets.find((a) => a.id === assetData.id) || assetData;
            await setDoc(doc(db, 'assets', assetToSave.id), assetToSave, { merge: true });
          }
        } else if (item.entity === 'workOrder') {
          const woData = item.data as WorkOrder;
          if (item.actionType === 'delete') {
            await deleteDoc(doc(db, 'workOrders', (item.data as { id: string }).id));
          } else {
            const woToSave = workOrders.find((w) => w.id === woData.id) || woData;
            await setDoc(doc(db, 'workOrders', woToSave.id), woToSave, { merge: true });
          }
        } else if (item.entity === 'sparePart') {
          const spData = item.data as SparePart;
          if (item.actionType === 'delete') {
            await deleteDoc(doc(db, 'spareParts', (item.data as { id: string }).id));
          } else {
            const spToSave = spareParts.find((s) => s.id === spData.id) || spData;
            await setDoc(doc(db, 'spareParts', spToSave.id), spToSave, { merge: true });
          }
        } else if (item.entity === 'preventiveTask') {
          const ptData = item.data as PreventiveTask;
          if (item.actionType === 'delete') {
            await deleteDoc(doc(db, 'preventiveTasks', (item.data as { id: string }).id));
          } else {
            const ptToSave = preventiveTasks.find((p) => p.id === ptData.id) || ptData;
            await setDoc(doc(db, 'preventiveTasks', ptToSave.id), ptToSave, { merge: true });
          }
        } else if (item.entity === 'incident') {
          const incData = item.data as IncidentReport;
          if (item.actionType === 'delete') {
            await deleteDoc(doc(db, 'incidents', (item.data as { id: string }).id));
          } else {
            const incToSave = incidents.find((i) => i.id === incData.id) || incData;
            await setDoc(doc(db, 'incidents', incToSave.id), incToSave, { merge: true });
          }
        }
        // Local-first entities (fuelRecord, dailyLog, sitePMPlan, attendance, leaveRequest)
        // are already persisted in localStorage + IndexedDB and marked synced
        syncedCount++;
      } catch (itemErr) {
        const msg = itemErr instanceof Error ? itemErr.message : String(itemErr);
        if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
          failedItems.push(item);
        } else {
          // Non-network rule notice: keep local state authoritative without blocking queue
          console.warn('Sync item notice:', itemErr);
          syncedCount++;
        }
      }
    }

    setSyncQueue(failedItems);
    const nowStr = new Date().toLocaleTimeString('fa-IR') + ' - ' + new Date().toLocaleDateString('fa-IR');
    setLastSyncTime(nowStr);
    localStorage.setItem('aranet_last_sync_time', nowStr);
    setIsSyncing(false);

    return { success: failedItems.length === 0, syncedCount };
  }, [isSyncing, isManualOffline, syncQueue, assets, workOrders, spareParts, preventiveTasks, incidents]);

  // Network listener & auto-sync on reconnect
  useEffect(() => {
    const handleOnline = () => {
      setIsBrowserOnline(true);
      if (!isManualOffline && syncQueue.length > 0) {
        triggerSync();
      }
    };

    const handleOffline = () => {
      setIsBrowserOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isManualOffline, syncQueue.length, triggerSync]);

  // Asset Actions
  const addAsset = (assetData: Omit<MachineryAsset, 'id'>) => {
    const newAsset: MachineryAsset = {
      ...assetData,
      id: 'ast-' + Date.now()
    };
    setAssets((prev) => [newAsset, ...prev]);
    enqueueAction('asset', 'create', `ثبت ماشین‌آلات جدید: ${newAsset.name} (${newAsset.code})`, newAsset);
  };

  const updateAsset = (id: string, patch: Partial<MachineryAsset>) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
    );
    enqueueAction('asset', 'update', `ویرایش مشخصات دستگاه کد ${patch.code || id}`, { id, patch });
  };

  const syncAllFleetSpecsFromCatalog = useCallback(
    (overwriteManual = true): number => {
      const todayFa = new Date().toLocaleDateString('fa-IR');
      let updatedCount = 0;
      const nextAssets = assets.map((a) => {
        const matched = queryOnlineMachineSpecs(
          `${a.code} ${a.model || ''}`,
          `${a.name} ${a.manufacturer || ''}`
        );
        if (!matched) return a;
        const hasManualEdits = a.serviceSpecs?.specsSource?.includes('دستی');
        if (!overwriteManual && hasManualEdits) return a;
        updatedCount++;
        return {
          ...a,
          serviceSpecs: {
            ...matched.specs,
            customSpecs: a.serviceSpecs?.customSpecs || matched.specs.customSpecs || [],
            lastSpecsUpdatedAt: todayFa
          }
        };
      });
      if (updatedCount > 0) {
        setAssets(nextAssets);
        enqueueAction(
          'asset',
          'update',
          `بروزرسانی مشخصات فنی، فیلترها و روغن‌های ${updatedCount} دستگاه ناوگان از کاتالوگ`,
          { updatedCount, timestamp: todayFa }
        );
      }
      return updatedCount;
    },
    [assets, enqueueAction]
  );

  const deleteAsset = (id: string) => {
    const target = assets.find((a) => a.id === id);
    setAssets((prev) => prev.filter((a) => a.id !== id));
    enqueueAction('asset', 'delete', `حذف دستگاه ${target?.name || id}`, { id });
  };

  const logAssetHours = (id: string, newHours: number) => {
    setAssets((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        return {
          ...a,
          runningHours: newHours
        };
      })
    );
    enqueueAction('asset', 'update', `ثبت کارکرد ساعت دستگاه ${id} به ${newHours} ساعت`, { id, newHours });
  };

  const transferAssetsSite = (
    assetIds: string[],
    workshopLocation: string,
    projectName?: string
  ) => {
    const cleanWorkshop = workshopLocation.trim();
    const cleanProject = projectName?.trim();
    if (!cleanWorkshop || assetIds.length === 0) return;

    const idSet = new Set(assetIds);
    setAssets((prev) =>
      prev.map((a) =>
        idSet.has(a.id)
          ? {
              ...a,
              workshopLocation: cleanWorkshop,
              ...(cleanProject ? { projectName: cleanProject } : {})
            }
          : a
      )
    );

    if (!customWorkshops.includes(cleanWorkshop)) {
      setCustomWorkshops((prev) => [cleanWorkshop, ...prev]);
    }
    if (cleanProject && !customProjects.includes(cleanProject)) {
      setCustomProjects((prev) => [cleanProject, ...prev]);
    }

    assetIds.forEach((id) => {
      enqueueAction(
        'asset',
        'update',
        `انتقال دستگاه ${id} به کارگاه ${cleanWorkshop}`,
        { id, workshopLocation: cleanWorkshop, projectName: cleanProject }
      );
    });
  };

  const setActiveSite = (workshop: string, project: string, applyToAssetIds?: string[]) => {
    const cleanWorkshop = workshop.trim();
    const cleanProject = project.trim();
    if (cleanWorkshop) {
      setActiveWorkshop(cleanWorkshop);
      if (!customWorkshops.includes(cleanWorkshop)) {
        setCustomWorkshops((prev) => [cleanWorkshop, ...prev]);
      }
    }
    if (cleanProject) {
      setActiveProject(cleanProject);
      if (!customProjects.includes(cleanProject)) {
        setCustomProjects((prev) => [cleanProject, ...prev]);
      }
    }
    if (applyToAssetIds && applyToAssetIds.length > 0 && cleanWorkshop) {
      transferAssetsSite(applyToAssetIds, cleanWorkshop, cleanProject || activeProject);
    }
  };

  const availableWorkshops = Array.from(
    new Set([
      activeWorkshop,
      ...customWorkshops,
      ...assets.map((a) => a.workshopLocation).filter(Boolean)
    ])
  );

  const availableProjects = Array.from(
    new Set([
      activeProject,
      ...customProjects,
      ...assets.map((a) => a.projectName).filter((p): p is string => Boolean(p))
    ])
  );

  // Work Orders Actions
  const addWorkOrder = (woData: Omit<WorkOrder, 'id' | 'orderNumber' | 'createdAt'>) => {
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const newWo: WorkOrder = {
      ...woData,
      id: 'wo-' + Date.now(),
      orderNumber: `WO-${randNum}`,
      createdAt: new Date().toLocaleDateString('fa-IR') + ' ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
    };
    setWorkOrders((prev) => [newWo, ...prev]);

    // If critical/emergency, update asset status to maintenance/breakdown
    if (woData.orderType === 'EM' || woData.priority === 'critical') {
      setAssets((prev) =>
        prev.map((a) => (a.id === woData.assetId ? { ...a, status: 'breakdown' as AssetStatus } : a))
      );
    }

    enqueueAction('workOrder', 'create', `صدور دستور کار ${newWo.orderNumber}: ${newWo.title}`, newWo);
  };

  const updateWorkOrder = (id: string, patch: Partial<WorkOrder>) => {
    setWorkOrders((prev) =>
      prev.map((wo) => (wo.id === id ? { ...wo, ...patch } : wo))
    );
    enqueueAction('workOrder', 'update', `ویرایش آفلاین دستور کار ${patch.orderNumber || id}`, { id, patch });
  };

  const deleteWorkOrder = (id: string) => {
    const target = workOrders.find((w) => w.id === id);
    setWorkOrders((prev) => prev.filter((wo) => wo.id !== id));
    enqueueAction('workOrder', 'delete', `حذف دستور کار ${target?.orderNumber || id}`, { id });
  };

  const updateWorkOrderStatus = (id: string, status: OrderStatus, notes?: string, downtimeMinutes?: number) => {
    setWorkOrders((prev) =>
      prev.map((wo) => {
        if (wo.id !== id) return wo;
        const updated: WorkOrder = {
          ...wo,
          status,
          technicianNotes: notes !== undefined ? notes : wo.technicianNotes,
          downtimeMinutes: downtimeMinutes !== undefined ? downtimeMinutes : wo.downtimeMinutes,
          completedAt: status === 'completed' ? new Date().toLocaleDateString('fa-IR') + ' ' + new Date().toLocaleTimeString('fa-IR') : wo.completedAt
        };

        // If completed, check if machine should return to operational
        if (status === 'completed') {
          setAssets((allAssets) =>
            allAssets.map((a) => (a.id === wo.assetId ? { ...a, status: 'operational' as AssetStatus } : a))
          );
        }

        return updated;
      })
    );
    enqueueAction('workOrder', 'update', `تغییر وضعیت دستور کار ${id} به ${status}`, { id, status, notes });
  };

  const bulkUpdateWorkOrderStatus = (ids: string[], status: OrderStatus) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const nowStr =
      new Date().toLocaleDateString('fa-IR') +
      ' ' +
      new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

    const affectedAssetIds = new Set<string>();
    workOrders.forEach((wo) => {
      if (idSet.has(wo.id)) {
        affectedAssetIds.add(wo.assetId);
      }
    });

    setWorkOrders((prev) =>
      prev.map((wo) => {
        if (!idSet.has(wo.id)) return wo;
        return {
          ...wo,
          status,
          completedAt: status === 'completed' ? nowStr : wo.completedAt
        };
      })
    );

    if (status === 'completed' && affectedAssetIds.size > 0) {
      setAssets((allAssets) =>
        allAssets.map((a) =>
          affectedAssetIds.has(a.id) ? { ...a, status: 'operational' as AssetStatus } : a
        )
      );
    }

    ids.forEach((id) => {
      enqueueAction('workOrder', 'update', `تغییر وضعیت گروهی دستور کار ${id} به ${status}`, {
        id,
        status
      });
    });
  };

  const addPartsToWorkOrder = (woId: string, partId: string, quantity: number): boolean => {
    const part = spareParts.find((p) => p.id === partId);
    if (!part || part.stockQuantity < quantity) return false;

    // Deduct stock
    setSpareParts((prev) =>
      prev.map((p) => (p.id === partId ? { ...p, stockQuantity: p.stockQuantity - quantity } : p))
    );

    // Add to work order
    setWorkOrders((prev) =>
      prev.map((wo) => {
        if (wo.id !== woId) return wo;
        const existingPartIndex = wo.partsUsed.findIndex((p) => p.partId === partId);
        let updatedParts = [...wo.partsUsed];
        if (existingPartIndex >= 0) {
          updatedParts[existingPartIndex].quantity += quantity;
        } else {
          updatedParts.push({
            partId: part.id,
            partCode: part.code,
            partName: part.name,
            quantity,
            unitCost: part.unitPrice
          });
        }
        return { ...wo, partsUsed: updatedParts };
      })
    );

    enqueueAction('sparePart', 'update', `تخصیص ${quantity} عدد ${part.name} به دستور کار ${woId}`, { woId, partId, quantity });
    return true;
  };

  // Preventive Maintenance Actions
  const updateChecklistItem = (taskId: string, itemId: string, status: 'pass' | 'fail' | 'warn') => {
    setPreventiveTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const updatedChecklist = task.checklist.map((item) =>
          item.id === itemId ? { ...item, status } : item
        );
        return { ...task, checklist: updatedChecklist };
      })
    );
    enqueueAction('preventiveTask', 'update', `بروزرسانی آیتم چک‌لیست در تسک ${taskId}`, { taskId, itemId, status });
  };

  const addPreventiveTask = (taskData: Omit<PreventiveTask, 'id' | 'taskCode'>) => {
    const randNum = Math.floor(100 + Math.random() * 900);
    const newTask: PreventiveTask = {
      ...taskData,
      id: 'pm-' + Date.now(),
      taskCode: `PM-${randNum}`
    };
    setPreventiveTasks((prev) => [newTask, ...prev]);
    enqueueAction('preventiveTask', 'create', `تعریف برنامه نت پیشگیرانه ${newTask.taskCode}`, newTask);
  };

  const updatePreventiveTask = (id: string, patch: Partial<PreventiveTask>) => {
    setPreventiveTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
    enqueueAction('preventiveTask', 'update', `ویرایش برنامه نت پیشگیرانه ${patch.taskCode || id}`, { id, patch });
  };

  const deletePreventiveTask = (id: string) => {
    const target = preventiveTasks.find((t) => t.id === id);
    setPreventiveTasks((prev) => prev.filter((t) => t.id !== id));
    enqueueAction('preventiveTask', 'delete', `حذف برنامه نت پیشگیرانه ${target?.taskCode || id}`, { id });
  };

  // Spare Parts Actions
  const updateSparePartStock = (id: string, quantityDelta: number, reason: string) => {
    setSpareParts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        return {
          ...p,
          stockQuantity: Math.max(0, p.stockQuantity + quantityDelta),
          lastRestockedDate: quantityDelta > 0 ? new Date().toLocaleDateString('fa-IR') : p.lastRestockedDate
        };
      })
    );
    enqueueAction('sparePart', 'update', `تغییر موجودی قطعه ${id}: ${quantityDelta > 0 ? '+' : ''}${quantityDelta} (${reason})`, { id, quantityDelta, reason });
  };

  const addSparePart = (partData: Omit<SparePart, 'id'>) => {
    const newPart: SparePart = {
      ...partData,
      id: 'sp-' + Date.now()
    };
    setSpareParts((prev) => [newPart, ...prev]);
    enqueueAction('sparePart', 'create', `ثبت قطعه یدکی جدید ${newPart.name} (${newPart.code})`, newPart);
  };

  const updateSparePart = (id: string, patch: Partial<SparePart>) => {
    setSpareParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
    enqueueAction('sparePart', 'update', `ویرایش مشخصات قطعه ${patch.name || id}`, { id, patch });
  };

  const deleteSparePart = (id: string) => {
    const target = spareParts.find((p) => p.id === id);
    setSpareParts((prev) => prev.filter((p) => p.id !== id));
    enqueueAction('sparePart', 'delete', `حذف قطعه ${target?.name || id}`, { id });
  };

  // Incidents Actions
  const submitIncident = (incidentData: Omit<IncidentReport, 'id' | 'reportNumber' | 'reportedAt' | 'status'>) => {
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const newInc: IncidentReport = {
      ...incidentData,
      id: 'inc-' + Date.now(),
      reportNumber: `INC-${randNum}`,
      reportedAt: new Date().toLocaleDateString('fa-IR') + ' ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      status: 'pending'
    };
    setIncidents((prev) => [newInc, ...prev]);

    // If line stopped, mark asset status
    if (newInc.isLineStopped) {
      setAssets((prev) =>
        prev.map((a) => (a.id === newInc.assetId ? { ...a, status: 'breakdown' as AssetStatus } : a))
      );
    }

    enqueueAction('incident', 'create', `ثبت گزارش توقف/خرابی اپراتور ${newInc.reportNumber}`, newInc);
  };

  const updateIncident = (id: string, patch: Partial<IncidentReport>) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === id ? { ...inc, ...patch } : inc))
    );
    enqueueAction('incident', 'update', `ویرایش گزارش خرابی ${patch.reportNumber || id}`, { id, patch });
  };

  const deleteIncident = (id: string) => {
    const target = incidents.find((i) => i.id === id);
    setIncidents((prev) => prev.filter((inc) => inc.id !== id));
    enqueueAction('incident', 'delete', `حذف گزارش خرابی ${target?.reportNumber || id}`, { id });
  };

  const convertIncidentToWorkOrder = (incidentId: string, assignedToName: string) => {
    const inc = incidents.find((i) => i.id === incidentId);
    if (!inc) return;

    const randNum = Math.floor(1000 + Math.random() * 9000);
    const woNumber = `WO-${randNum}`;
    const newWo: WorkOrder = {
      id: 'wo-' + Date.now(),
      orderNumber: woNumber,
      assetId: inc.assetId,
      assetCode: inc.assetCode,
      assetName: inc.assetName,
      title: `رفع خرابی گزارش شده در ${inc.reportNumber}: ${inc.description.slice(0, 50)}...`,
      description: inc.description,
      orderType: 'EM',
      priority: inc.priority === 'critical' ? 'critical' : 'high',
      status: 'in_progress',
      assignedToName: assignedToName || 'سرپرست فنی مکانیک',
      assignedToRole: 'تکنسین تعمیرات اضطراری',
      reportedBy: `${inc.operatorName} (از طریق ثبت خرابی اپراتور)`,
      downtimeMinutes: inc.isLineStopped ? 60 : 0,
      estimatedHours: 3,
      actualHours: 0,
      partsUsed: [],
      createdAt: new Date().toLocaleDateString('fa-IR') + ' ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
    };

    setWorkOrders((prev) => [newWo, ...prev]);
    setIncidents((prev) =>
      prev.map((i) => (i.id === incidentId ? { ...i, status: 'converted_to_wo', linkedWorkOrderId: newWo.id } : i))
    );

    enqueueAction('incident', 'update', `تبدیل گزارش خرابی ${inc.reportNumber} به دستور کار اضطراری ${woNumber}`, { incidentId, woNumber });
  };

  // Site PM Plans, Fuel Records, and Daily Logs Actions
  const recordSitePMService: OfflineSyncContextType['recordSitePMService'] = ({
    planId,
    assetId,
    newMeter,
    date,
    technician,
    notes,
    parts = [],
  }) => {
    const plan = sitePMPlans.find((p) => p.id === planId);
    const asset = assets.find((a) => a.id === assetId);
    if (!plan || !asset) return;

    const validParts = parts.filter((p) => p.quantity > 0);
    const usedPartsForWO: UsedPart[] = [];
    const partNames: string[] = [];

    if (validParts.length > 0) {
      setSpareParts((prev) =>
        prev.map((sp) => {
          const match = validParts.find((vp) => vp.partId === sp.id);
          if (!match) return sp;
          const deducted = Math.min(sp.stockQuantity, match.quantity);
          if (deducted > 0) {
            usedPartsForWO.push({
              partId: sp.id,
              partCode: sp.code,
              partName: sp.name,
              quantity: deducted,
              unitCost: sp.unitPrice,
            });
            partNames.push(`${sp.name} (${deducted} ${sp.unit})`);
          }
          return { ...sp, stockQuantity: Math.max(0, sp.stockQuantity - match.quantity) };
        })
      );
    }

    setSitePMPlans((prev) =>
      prev.map((p) =>
        p.id === planId
          ? {
              ...p,
              lastMeter: newMeter,
              lastDate: date,
              lastNotes: notes,
              lastServicedBy: technician,
              lastPartsUsed: partNames,
            }
          : p
      )
    );

    const updatedHours = Math.max(asset.runningHours || 0, newMeter);
    const updatedNext = newMeter + plan.interval;
    const assetPatch: Partial<MachineryAsset> = {
      runningHours: updatedHours,
      lastServiceHours: newMeter,
      nextServiceHours: updatedNext,
      lastServiceDate: date,
    };

    setAssets((prev) => prev.map((a) => (a.id === assetId ? { ...a, ...assetPatch } : a)));
    enqueueAction('asset', 'update', `ثبت سرویس دوره‌ای ${plan.interval} ${plan.unit} برای ${asset.name}`, {
      id: assetId,
      ...assetPatch,
    });

    const randNum = Math.floor(1000 + Math.random() * 9000);
    const newWo: WorkOrder = {
      id: 'wo-pm-' + Date.now(),
      orderNumber: `WO-PM-${randNum}`,
      assetId: asset.id,
      assetCode: asset.code,
      assetName: asset.name,
      title: `انجام سرویس دوره‌ای ${plan.interval} ${plan.unit === 'km' ? 'کیلومتری' : 'ساعته'}`,
      description:
        plan.tasks.map((t) => t.fa).join(' · ') +
        (notes ? `\nتوضیحات تکنسین: ${notes}` : ''),
      orderType: 'PM',
      priority: 'medium',
      status: 'completed',
      assignedToName: technician || 'تکنسین نت کارگاه',
      assignedToRole: 'تکنسین فنی نت',
      reportedBy: 'برنامه PM دوره‌ای کارگاه',
      downtimeMinutes: 60,
      estimatedHours: 2,
      actualHours: 2,
      partsUsed: usedPartsForWO,
      createdAt: date,
      completedAt: date,
      technicianNotes: notes || 'سرویس دوره‌ای با موفقیت انجام و در پرونده دستگاه ثبت شد.',
    };

    setWorkOrders((prev) => [newWo, ...prev]);
    enqueueAction('workOrder', 'create', `ثبت سرویس PM تکمیل‌شده ${newWo.orderNumber}`, newWo);
  };

  const addSitePMPlan = (planData: Omit<SiteServicePlan, 'id'>) => {
    const newPlan: SiteServicePlan = {
      ...planData,
      id: `${planData.equipmentId}-${planData.interval}-${Date.now().toString(36)}`,
    };
    setSitePMPlans((prev) => [newPlan, ...prev]);
    enqueueAction('sitePMPlan', 'create', `ثبت برنامه سرویس ${newPlan.interval} ${newPlan.unit} دستگاه ${newPlan.equipmentId}`, newPlan);
  };

  const updateSitePMPlan = (id: string, patch: Partial<SiteServicePlan>) => {
    setSitePMPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    enqueueAction('sitePMPlan', 'update', `ویرایش برنامه سرویس دوره‌ای ${patch.equipmentId || id}`, { id, patch });
  };

  const deleteSitePMPlan = (id: string) => {
    setSitePMPlans((prev) => prev.filter((p) => p.id !== id));
    enqueueAction('sitePMPlan', 'delete', `حذف برنامه سرویس دوره‌ای ${id}`, { id });
  };

  const addFuelRecord = (recordData: Omit<FuelRecord, 'id'>) => {
    const newRec: FuelRecord = {
      ...recordData,
      id: 'fuel-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    };
    setFuelRecords((prev) => [newRec, ...prev]);
    enqueueAction('fuelRecord', 'create', `ثبت تراکنش سوخت ${newRec.liters} لیتر`, newRec);
  };

  const updateFuelRecord = (id: string, patch: Partial<FuelRecord>) => {
    setFuelRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    enqueueAction('fuelRecord', 'update', `ویرایش تراکنش سوخت ${id}`, { id, patch });
  };

  const deleteFuelRecord = (id: string) => {
    setFuelRecords((prev) => prev.filter((r) => r.id !== id));
    enqueueAction('fuelRecord', 'delete', `حذف تراکنش سوخت ${id}`, { id });
  };

  const addDailyLog = (logData: Omit<DailyMeterLog, 'id'>) => {
    const newLog: DailyMeterLog = {
      ...logData,
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    };
    setDailyLogs((prev) => [newLog, ...prev]);
    enqueueAction('dailyLog', 'create', `ثبت کارکرد روزانه ${newLog.assetCode}`, newLog);

    if (logData.meterReading != null) {
      const target = assets.find((a) => a.id === logData.assetId);
      if (target && logData.meterReading > target.runningHours) {
        logAssetHours(target.id, logData.meterReading);
      }
    }
  };

  const updateDailyLog = (id: string, patch: Partial<DailyMeterLog>) => {
    setDailyLogs((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    enqueueAction('dailyLog', 'update', `ویرایش گزارش کارکرد روزانه ${patch.assetCode || id}`, { id, patch });

    if (patch.meterReading != null && patch.assetId) {
      const target = assets.find((a) => a.id === patch.assetId);
      if (target && patch.meterReading > target.runningHours) {
        logAssetHours(target.id, patch.meterReading);
      }
    }
  };

  const deleteDailyLog = (id: string) => {
    setDailyLogs((prev) => prev.filter((l) => l.id !== id));
    enqueueAction('dailyLog', 'delete', `حذف گزارش کارکرد روزانه ${id}`, { id });
  };

  // Personnel Attendance & Leave Actions
  const upsertAttendanceRecord: OfflineSyncContextType['upsertAttendanceRecord'] = (recordData) => {
    const nowTime = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    setAttendanceRecords((prev) => {
      const idx = prev.findIndex(
        (r) => r.personnelId === recordData.personnelId && r.date === recordData.date
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          ...recordData,
          recordedAt: nowTime
        };
        return updated;
      }
      const created: AttendanceRecord = {
        ...recordData,
        id: `att-${recordData.personnelId}-${recordData.date}-${Date.now().toString(36)}`,
        recordedAt: nowTime
      };
      return [created, ...prev];
    });
  };

  const bulkMarkAttendance: OfflineSyncContextType['bulkMarkAttendance'] = (date, records) => {
    const nowTime = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    setAttendanceRecords((prev) => {
      const next = [...prev];
      records.forEach((rec) => {
        const idx = next.findIndex(
          (r) => r.personnelId === rec.personnelId && r.date === date
        );
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            ...rec,
            date,
            recordedAt: nowTime
          };
        } else {
          next.unshift({
            ...rec,
            id: `att-${rec.personnelId}-${date}-${Math.random().toString(36).slice(2, 6)}`,
            date,
            recordedAt: nowTime
          });
        }
      });
      return next;
    });
  };

  const deleteAttendanceRecord = (id: string) => {
    setAttendanceRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const addLeaveRequest: OfflineSyncContextType['addLeaveRequest'] = (reqData) => {
    const randNum = Math.floor(100 + Math.random() * 900);
    const newReq: LeaveRequest = {
      ...reqData,
      id: 'lv-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      requestNumber: `LV-1405-${randNum}`,
      status: 'pending',
      createdAt: new Date().toLocaleDateString('fa-IR')
    };
    setLeaveRequests((prev) => [newReq, ...prev]);
  };

  const updateLeaveRequestStatus: OfflineSyncContextType['updateLeaveRequestStatus'] = (
    id,
    status,
    approvedBy
  ) => {
    const target = leaveRequests.find((l) => l.id === id);
    setLeaveRequests((prev) =>
      prev.map((l) =>
        l.id === id
          ? {
              ...l,
              status,
              approvedBy: approvedBy || l.approvedBy || 'مدیریت نت OMK'
            }
          : l
      )
    );

    if (target && status === 'approved') {
      const dates = enumerateISODates(target.startDate, target.endDate);
      const attStatus =
        target.leaveType === 'sick'
          ? 'sick_leave'
          : target.leaveType === 'mission'
          ? 'mission'
          : 'leave';
      const nowTime = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
      setAttendanceRecords((prev) => {
        const next = [...prev];
        dates.forEach((d) => {
          const idx = next.findIndex((r) => r.personnelId === target.personnelId && r.date === d);
          const payload: Omit<AttendanceRecord, 'id'> = {
            personnelId: target.personnelId,
            personnelName: target.personnelName,
            personnelCode: target.personnelCode,
            role: target.role,
            workshopLocation: target.workshopLocation,
            date: d,
            status: attStatus,
            leaveType: target.leaveType,
            note: `ثبت خودکار از ${target.requestNumber}: ${target.reason}`,
            recordedAt: nowTime
          };
          if (idx >= 0) {
            next[idx] = { ...next[idx], ...payload };
          } else {
            next.unshift({
              ...payload,
              id: `att-lv-${target.personnelId}-${d}-${Math.random().toString(36).slice(2, 5)}`
            });
          }
        });
        return next;
      });
    }
  };

  const deleteLeaveRequest = (id: string) => {
    setLeaveRequests((prev) => prev.filter((l) => l.id !== id));
  };

  // Import / Export JSON Backup
  const exportDatabaseJSON = () => {
    let savedUsers = initialUsers;
    try {
      const u = localStorage.getItem('aranet_cmms_users');
      if (u) savedUsers = JSON.parse(u);
    } catch {
      // Fallback
    }
    const data = {
      version: '2.2',
      exportedAt: new Date().toISOString(),
      activeWorkshop,
      activeProject,
      users: savedUsers,
      assets,
      workOrders,
      preventiveTasks,
      sitePMPlans,
      spareParts,
      incidents,
      fuelRecords,
      dailyLogs,
      attendanceRecords,
      leaveRequests,
      syncQueue
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OMK-CMMS-Backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importDatabaseJSON = (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (data.activeWorkshop) setActiveWorkshop(data.activeWorkshop);
      if (data.activeProject) setActiveProject(data.activeProject);
      if (data.users) {
        localStorage.setItem('aranet_cmms_users', JSON.stringify(data.users));
        window.dispatchEvent(new CustomEvent('omk:users-imported', { detail: data.users }));
      }
      if (data.assets) setAssets(data.assets);
      if (data.workOrders) setWorkOrders(data.workOrders);
      if (data.preventiveTasks) setPreventiveTasks(data.preventiveTasks);
      if (data.sitePMPlans) setSitePMPlans(data.sitePMPlans);
      if (data.spareParts) setSpareParts(data.spareParts);
      if (data.incidents) setIncidents(data.incidents);
      if (data.fuelRecords) setFuelRecords(data.fuelRecords);
      if (data.dailyLogs) setDailyLogs(data.dailyLogs);
      if (data.attendanceRecords) setAttendanceRecords(data.attendanceRecords);
      if (data.leaveRequests) setLeaveRequests(data.leaveRequests);
      return true;
    } catch (e) {
      console.error('Import failed', e);
      return false;
    }
  };

  const resetToDefaultData = () => {
    setAssets(initialAssets);
    setWorkOrders(initialWorkOrders);
    setPreventiveTasks(initialPreventiveTasks);
    setSitePMPlans(rawSitePMPlans);
    setSpareParts(initialSpareParts);
    setIncidents(initialIncidents);
    setFuelRecords(
      rawSiteFuelRecords.map((r, idx) => ({
        id: `fuel-seed-${idx}`,
        equipmentId: r.equipmentId,
        date: r.date,
        liters: r.liters,
        type: r.type === 'receipt' ? 'receipt' : 'issue',
        note: r.note,
      }))
    );
    setDailyLogs([]);
    setAttendanceRecords(buildInitialAttendance());
    setLeaveRequests(buildInitialLeaves());
    setSyncQueue([]);
    localStorage.clear();
  };

  const clearSyncQueue = () => {
    setSyncQueue([]);
  };

  return (
    <OfflineSyncContext.Provider
      value={{
        isOnline,
        isBrowserOnline,
        isManualOffline,
        setManualOffline,
        isSyncing,
        lastSyncTime,
        syncQueue,
        assets,
        workOrders,
        preventiveTasks,
        sitePMPlans,
        spareParts,
        incidents,
        fuelRecords,
        dailyLogs,
        attendanceRecords,
        leaveRequests,
        addAsset,
        updateAsset,
        deleteAsset,
        logAssetHours,
        transferAssetsSite,
        syncAllFleetSpecsFromCatalog,
        activeWorkshop,
        activeProject,
        availableWorkshops,
        availableProjects,
        setActiveSite,
        addWorkOrder,
        updateWorkOrder,
        deleteWorkOrder,
        updateWorkOrderStatus,
        bulkUpdateWorkOrderStatus,
        addPartsToWorkOrder,
        updateChecklistItem,
        addPreventiveTask,
        updatePreventiveTask,
        deletePreventiveTask,
        recordSitePMService,
        addSitePMPlan,
        updateSitePMPlan,
        deleteSitePMPlan,
        addFuelRecord,
        updateFuelRecord,
        deleteFuelRecord,
        addDailyLog,
        updateDailyLog,
        deleteDailyLog,
        upsertAttendanceRecord,
        bulkMarkAttendance,
        deleteAttendanceRecord,
        addLeaveRequest,
        updateLeaveRequestStatus,
        deleteLeaveRequest,
        updateSparePartStock,
        addSparePart,
        updateSparePart,
        deleteSparePart,
        submitIncident,
        updateIncident,
        deleteIncident,
        convertIncidentToWorkOrder,
        triggerSync,
        clearSyncQueue,
        exportDatabaseJSON,
        importDatabaseJSON,
        resetToDefaultData
      }}
    >
      {children}
    </OfflineSyncContext.Provider>
  );
};

export const useOfflineSync = () => {
  const context = useContext(OfflineSyncContext);
  if (!context) {
    throw new Error('useOfflineSync must be used within an OfflineSyncProvider');
  }
  return context;
};
