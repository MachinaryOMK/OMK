import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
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
  LeaveRequestStatus,
  FleetDocumentRecord,
  DriverHandoverRecord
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
import {
  DEFAULT_PROJECT,
  DEFAULT_WORKSHOP,
  normalizeProjectName,
  normalizeWorkshopName,
} from '../constants/site';
import { getTodayISODate, shiftISODate, enumerateISODates } from '../utils/dateUtils';
import {
  exportAttachmentsFromIndexedDB,
  importAttachmentsToIndexedDB,
  saveSnapshotToIndexedDB,
  loadSnapshotFromIndexedDB,
  requestPersistentStorage,
  loadAttachmentFromIndexedDB
} from '../utils/offlineStorage';
import type { AttachmentArchiveItem } from '../utils/offlineStorage';
import { auth, db, storage } from '../firebase';
import { useAuth } from './AuthContext';
import { synchronizeWithLocalHost, testLocalSyncHost } from '../utils/localDeviceSync';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { deleteObject, ref as storageRef, uploadBytes } from 'firebase/storage';
import { onAuthStateChanged } from 'firebase/auth';
import { queryOnlineMachineSpecs } from '../data/earthmovingDatabase';

interface OfflineSyncContextType {
  isOnline: boolean;
  isBrowserOnline: boolean;
  isManualOffline: boolean;
  setManualOffline: (offline: boolean) => void;
  isSyncing: boolean;
  lastSyncTime: string | null;
  syncQueue: SyncAction[];
  cloudSyncReady: boolean;
  syncError: string | null;
  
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
  customJobTitles: string[];
  addCustomJobTitle: (title: string) => boolean;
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
  fleetDocuments: FleetDocumentRecord[];
  handovers: DriverHandoverRecord[];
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
  addFleetDocument: (record: FleetDocumentRecord) => void;
  deleteFleetDocument: (id: string) => void;
  addHandover: (record: DriverHandoverRecord) => void;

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
  exportDatabaseJSON: () => Promise<void>;
  importDatabaseJSON: (jsonString: string) => Promise<boolean>;
  mergeDatabaseJSON: (jsonString: string) => Promise<{ success: boolean; conflictCount: number; error?: string }>;
  createLocalSyncSnapshot: () => Promise<string>;
  applyLocalSyncSnapshot: (jsonString: string) => Promise<boolean>;
  localPeerConfig: LocalPeerConfig | null;
  localPeerSyncStatus: LocalPeerSyncStatus;
  configureLocalPeer: (baseUrl: string, pairingKey: string) => Promise<{ success: boolean; error?: string }>;
  clearLocalPeer: () => void;
  synchronizeLocalPeer: () => Promise<{ success: boolean; error?: string }>;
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
const FLEET_DOCUMENTS_KEY = 'omk_fleet_documents_v1';
const HANDOVERS_KEY = 'omk_fleet_handovers_v1';
const LOCAL_SYNC_TOMBSTONES_KEY = 'omk_local_sync_tombstones_v1';
const LOCAL_SYNC_DEVICE_ID_KEY = 'omk_local_sync_device_id_v1';

interface LocalSyncTombstone {
  entity: SyncAction['entity'];
  id: string;
  timestamp: string;
}

interface LocalPeerConfig {
  baseUrl: string;
  pairingKey: string;
}

interface LocalPeerSyncStatus {
  isSyncing: boolean;
  lastSuccess: string | null;
  error: string | null;
  conflictCount: number;
}

const LOCAL_PEER_CONFIG_KEY = 'omk_local_peer_config_v1';

const readLocalPeerConfig = (): LocalPeerConfig | null => {
  try {
    const saved = localStorage.getItem(LOCAL_PEER_CONFIG_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : null;
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    return typeof record.baseUrl === 'string' && typeof record.pairingKey === 'string'
      ? { baseUrl: record.baseUrl, pairingKey: record.pairingKey }
      : null;
  } catch (error) {
    console.error('Unable to load paired local sync host:', error);
    return null;
  }
};

const readLocalSyncTombstones = (): LocalSyncTombstone[] => {
  try {
    const saved = localStorage.getItem(LOCAL_SYNC_TOMBSTONES_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is LocalSyncTombstone =>
            typeof item?.entity === 'string' &&
            typeof item?.id === 'string' &&
            typeof item?.timestamp === 'string'
        )
      : [];
  } catch (error) {
    console.error('Unable to load local sync deletions:', error);
    return [];
  }
};

const getLocalSyncDeviceId = (): string => {
  const saved = localStorage.getItem(LOCAL_SYNC_DEVICE_ID_KEY);
  if (saved) return saved;
  const id = `device-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(LOCAL_SYNC_DEVICE_ID_KEY, id);
  return id;
};
const SYNC_COLLECTIONS: Partial<Record<SyncAction['entity'], string>> = {
  asset: 'assets',
  workOrder: 'workOrders',
  sparePart: 'spareParts',
  preventiveTask: 'preventiveTasks',
  incident: 'incidents',
  sitePMPlan: 'sitePMPlans',
  fuelRecord: 'fuelRecords',
  dailyLog: 'dailyLogs',
  attendance: 'attendance',
  leaveRequest: 'leaveRequests',
  fleetDocument: 'fleetDocuments',
  handover: 'handovers',
  user: 'users',
};

function readStoredList<T>(key: string): T[] {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch (error) {
    console.error(`Unable to load cached records (${key}):`, error);
    return [];
  }
}

function getSyncActionId(action: SyncAction): string | undefined {
  if (!action.data || typeof action.data !== 'object') return undefined;
  const record = action.data as Record<string, unknown>;
  return typeof record.id === 'string' ? record.id : undefined;
}

const mergeRecordLists = (
  existing: unknown,
  incoming: unknown,
  sourceId: string
): { records: Record<string, unknown>[]; conflictCount: number } => {
  const records = Array.isArray(existing)
    ? existing.filter(
        (item): item is Record<string, unknown> & { id: string } =>
          typeof item?.id === 'string'
      )
    : [];
  const byId = new Map(records.map((record) => [record.id, record]));
  let conflictCount = 0;
  const sourceSuffix = sourceId.replace(/[^a-zA-Z0-9_-]/g, '').slice(-8) || 'device';

  if (!Array.isArray(incoming)) return { records, conflictCount };
  for (const candidate of incoming) {
    if (!candidate || typeof candidate !== 'object' || typeof candidate.id !== 'string') continue;
    const record = candidate as Record<string, unknown> & { id: string };
    const current = byId.get(record.id);
    if (!current) {
      records.push(record);
      byId.set(record.id, record);
      continue;
    }
    if (JSON.stringify(current) === JSON.stringify(record)) continue;

    const conflictId = `${record.id}--conflict-${sourceSuffix}`;
    if (!byId.has(conflictId)) {
      const conflict = {
        ...record,
        id: conflictId,
        syncConflictOf: record.id,
        syncConflictSource: sourceId,
      };
      records.push(conflict);
      byId.set(conflictId, conflict);
      conflictCount += 1;
    }
  }
  return { records, conflictCount };
};

const mergeAttachmentArchives = (
  existing: AttachmentArchiveItem[],
  incoming: AttachmentArchiveItem[],
  sourceId: string
): { attachments: AttachmentArchiveItem[]; conflictCount: number } => {
  const attachments = [...existing];
  const byId = new Map(attachments.map((item) => [item.id, item]));
  let conflictCount = 0;
  const sourceSuffix = sourceId.replace(/[^a-zA-Z0-9_-]/g, '').slice(-8) || 'device';
  for (const attachment of incoming) {
    const current = byId.get(attachment.id);
    if (!current) {
      attachments.push(attachment);
      byId.set(attachment.id, attachment);
    } else if (current.data !== attachment.data || current.type !== attachment.type) {
      const conflictId = `${attachment.id}--conflict-${sourceSuffix}`;
      if (!byId.has(conflictId)) {
        const conflict = { ...attachment, id: conflictId };
        attachments.push(conflict);
        byId.set(conflictId, conflict);
        conflictCount += 1;
      }
    }
  }
  return { attachments, conflictCount };
};

const buildInitialAttendance = (): AttendanceRecord[] => {
  const today = getTodayISODate();
  return initialUsers.filter((user) => !user.id.startsWith('driver-seed-')).map((u, idx) => ({
    id: `att-seed-${u.id}-${today}`,
    personnelId: u.id,
    personnelName: u.fullName,
    personnelCode: u.personnelCode,
    role: u.role,
    workshopLocation: u.workshopLocation || DEFAULT_WORKSHOP,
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
      workshopLocation: DEFAULT_WORKSHOP,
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
      workshopLocation: DEFAULT_WORKSHOP,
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

const normalizeSiteAsset = (asset: MachineryAsset): MachineryAsset => ({
  ...asset,
  workshopLocation: normalizeWorkshopName(asset.workshopLocation),
  projectName: normalizeProjectName(asset.projectName),
});

const normalizeSiteRecord = <T extends object>(record: T): T => {
  const normalized = { ...record } as Record<string, unknown>;
  if (typeof normalized.workshopLocation === 'string') {
    normalized.workshopLocation = normalizeWorkshopName(normalized.workshopLocation);
  }
  if (typeof normalized.workshop === 'string') {
    normalized.workshop = normalizeWorkshopName(normalized.workshop);
  }
  if (typeof normalized.location === 'string') {
    normalized.location = normalizeWorkshopName(normalized.location);
  }
  if (typeof normalized.projectName === 'string') {
    normalized.projectName = normalizeProjectName(normalized.projectName);
  }
  return normalized as T;
};

const normalizeNameList = (
  value: unknown,
  defaults: string[],
  normalize: (name?: string) => string
): string[] => {
  const savedNames = Array.isArray(value)
    ? value.filter((name): name is string => typeof name === 'string').map(normalize)
    : [];
  return Array.from(new Set([...defaults, ...savedNames]));
};

export const OfflineSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, isLocallyAuthenticated } = useAuth();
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
  const [cloudUserId, setCloudUserId] = useState<string | null>(auth.currentUser?.uid || null);
  const [cloudSyncReady, setCloudSyncReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(() => {
    return localStorage.getItem('aranet_last_sync_time') || 'لحظاتی پیش';
  });
  const [localSyncTombstones, setLocalSyncTombstones] = useState<LocalSyncTombstone[]>(
    readLocalSyncTombstones
  );
  const [localPeerConfig, setLocalPeerConfig] = useState<LocalPeerConfig | null>(
    readLocalPeerConfig
  );
  const [localPeerSyncStatus, setLocalPeerSyncStatus] = useState<LocalPeerSyncStatus>({
    isSyncing: false,
    lastSuccess: null,
    error: null,
    conflictCount: 0,
  });
  const localPeerSyncInProgressRef = useRef(false);

  const [activeWorkshop, setActiveWorkshop] = useState<string>(() => {
    return normalizeWorkshopName(localStorage.getItem('omk_active_workshop') || undefined);
  });

  const [activeProject, setActiveProject] = useState<string>(() => {
    return normalizeProjectName(localStorage.getItem('omk_active_project') || undefined);
  });

  const [customWorkshops, setCustomWorkshops] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('omk_custom_workshops');
      return saved
        ? normalizeNameList(JSON.parse(saved), [DEFAULT_WORKSHOP], normalizeWorkshopName)
        : [DEFAULT_WORKSHOP, 'کارگاه بندرعباس', 'کارگاه مرکزی سیرجان'];
    } catch {
      return [DEFAULT_WORKSHOP];
    }
  });

  const [customProjects, setCustomProjects] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('omk_custom_projects');
      return saved
        ? normalizeNameList(JSON.parse(saved), [DEFAULT_PROJECT], normalizeProjectName)
        : [DEFAULT_PROJECT, 'پروژه توسعه بندر شهید بهشتی', 'پروژه آزادراهی و خاک‌برداری'];
    } catch {
      return [DEFAULT_PROJECT];
    }
  });

  const [customJobTitles, setCustomJobTitles] = useState<string[]>(() =>
    readStoredList<string>('omk_custom_job_titles')
  );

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
      if (!saved) return initialAssets.map(normalizeSiteAsset);
      const parsed: MachineryAsset[] = JSON.parse(saved);
      if (!needsFleetMigration) {
        const seedMap = new Map(initialAssets.map((asset) => [asset.id, asset]));
        return upgradeStaleFleetSpecs(parsed.map((asset) => normalizeSiteAsset({
          ...asset,
          plateNumber: asset.plateNumber || seedMap.get(asset.id)?.plateNumber || undefined
        })));
      }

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
          plateNumber: existing.plateNumber || seedAsset.plateNumber,
        };
      });
      return upgradeStaleFleetSpecs([...updatedSiteAssets, ...customUserAssets].map(normalizeSiteAsset));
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
      if (!needsFleetMigration) return parsed.map(normalizeSiteRecord);
      const nonLegacy = parsed.filter((i) => !LEGACY_DEMO_ASSET_IDS.has(i.assetId));
      const existingIds = new Set(nonLegacy.map((i) => i.id));
      const newSeeds = initialIncidents.filter((s) => !existingIds.has(s.id));
      return [...nonLegacy, ...newSeeds].map(normalizeSiteRecord);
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
      return saved
        ? (JSON.parse(saved) as DailyMeterLog[]).map(normalizeSiteRecord)
        : [];
    } catch {
      return [];
    }
  });

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem('omk_db_attendance');
      return saved
        ? (JSON.parse(saved) as AttendanceRecord[]).map(normalizeSiteRecord)
        : buildInitialAttendance();
    } catch {
      return buildInitialAttendance();
    }
  });

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(() => {
    try {
      const saved = localStorage.getItem('omk_db_leaves');
      return saved
        ? (JSON.parse(saved) as LeaveRequest[]).map(normalizeSiteRecord)
        : buildInitialLeaves();
    } catch {
      return buildInitialLeaves();
    }
  });

  const [fleetDocuments, setFleetDocuments] = useState<FleetDocumentRecord[]>(() =>
    readStoredList<FleetDocumentRecord>(FLEET_DOCUMENTS_KEY)
  );
  const [handovers, setHandovers] = useState<DriverHandoverRecord[]>(() =>
    readStoredList<DriverHandoverRecord>(HANDOVERS_KEY).map(normalizeSiteRecord)
  );

  const liveDataRef = useRef({
    assets,
    workOrders,
    preventiveTasks,
    spareParts,
    incidents,
    sitePMPlans,
    fuelRecords,
    dailyLogs,
    attendanceRecords,
    leaveRequests,
    fleetDocuments,
    handovers,
    syncQueue,
  });
  liveDataRef.current = {
    assets,
    workOrders,
    preventiveTasks,
    spareParts,
    incidents,
    sitePMPlans,
    fuelRecords,
    dailyLogs,
    attendanceRecords,
    leaveRequests,
    fleetDocuments,
    handovers,
    syncQueue,
  };
  const remoteIdsRef = useRef(new Map<string, Set<string>>());
  const sharedConfigExistsRef = useRef(false);
  const syncInProgressRef = useRef(false);
  const lastAutoSyncKeyRef = useRef<string | null>(null);

  useEffect(() => onAuthStateChanged(auth, (user) => {
    setCloudUserId(user?.uid || null);
    setCloudSyncReady(false);
    setSyncError(null);
  }), []);

  // LocalStorage Persist effects
  useEffect(() => {
    localStorage.setItem('aranet_sync_queue', JSON.stringify(syncQueue));
  }, [syncQueue]);

  useEffect(() => {
    localStorage.setItem(LOCAL_SYNC_TOMBSTONES_KEY, JSON.stringify(localSyncTombstones));
  }, [localSyncTombstones]);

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
    localStorage.setItem(FLEET_DOCUMENTS_KEY, JSON.stringify(fleetDocuments));
  }, [fleetDocuments]);

  useEffect(() => {
    localStorage.setItem(HANDOVERS_KEY, JSON.stringify(handovers));
  }, [handovers]);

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

  useEffect(() => {
    localStorage.setItem('omk_custom_job_titles', JSON.stringify(customJobTitles));
  }, [customJobTitles]);

  // Request persistent storage & restore from IndexedDB snapshot if localStorage was wiped
  useEffect(() => {
    requestPersistentStorage().catch(() => {});

    const hasAssetsInLS = Boolean(localStorage.getItem('aranet_db_assets'));
    if (!hasAssetsInLS) {
      loadSnapshotFromIndexedDB<Record<string, unknown>>('omk_full_snapshot').then((snap) => {
        if (!snap) return;
        if (Array.isArray(snap.assets)) {
          setAssets((snap.assets as MachineryAsset[]).map(normalizeSiteAsset));
        }
        if (Array.isArray(snap.workOrders)) setWorkOrders(snap.workOrders as WorkOrder[]);
        if (Array.isArray(snap.preventiveTasks)) setPreventiveTasks(snap.preventiveTasks as PreventiveTask[]);
        if (Array.isArray(snap.sitePMPlans)) setSitePMPlans(snap.sitePMPlans as SiteServicePlan[]);
        if (Array.isArray(snap.spareParts)) setSpareParts(snap.spareParts as SparePart[]);
        if (Array.isArray(snap.incidents)) {
          setIncidents((snap.incidents as IncidentReport[]).map(normalizeSiteRecord));
        }
        if (Array.isArray(snap.fuelRecords)) setFuelRecords(snap.fuelRecords as FuelRecord[]);
        if (Array.isArray(snap.dailyLogs)) {
          setDailyLogs((snap.dailyLogs as DailyMeterLog[]).map(normalizeSiteRecord));
        }
        if (Array.isArray(snap.attendanceRecords)) {
          setAttendanceRecords((snap.attendanceRecords as AttendanceRecord[]).map(normalizeSiteRecord));
        }
        if (Array.isArray(snap.leaveRequests)) {
          setLeaveRequests((snap.leaveRequests as LeaveRequest[]).map(normalizeSiteRecord));
        }
        if (Array.isArray(snap.fleetDocuments)) setFleetDocuments(snap.fleetDocuments as FleetDocumentRecord[]);
        if (Array.isArray(snap.handovers)) {
          setHandovers((snap.handovers as DriverHandoverRecord[]).map(normalizeSiteRecord));
        }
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
        fleetDocuments,
        handovers,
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
    fleetDocuments,
    handovers,
    syncQueue
  ]);

  useEffect(() => {
    if (!cloudUserId) {
      remoteIdsRef.current.clear();
      setCloudSyncReady(false);
      return;
    }

    const requiredCollections = [
      'assets',
      'workOrders',
      'preventiveTasks',
      'spareParts',
      'incidents',
      'sitePMPlans',
      'fuelRecords',
      'dailyLogs',
      'attendance',
      'leaveRequests',
      'fleetDocuments',
      'handovers',
      'sharedSettings',
    ];
    const serverSnapshots = new Set<string>();
    let active = true;

    const subscribeCollection = <T extends { id: string }>(
      collectionName: string,
      entity: SyncAction['entity'],
      setRecords: (records: T[]) => void,
      getLocalRecords: () => T[]
    ) => onSnapshot(
      collection(db, collectionName),
      { includeMetadataChanges: true },
      (snapshot) => {
        const remoteRecords = snapshot.docs.map(
          (item) => ({ ...item.data(), id: item.id }) as T
        );
        const remoteIds = new Set(remoteRecords.map((record) => record.id));
        const previousIds =
          remoteIdsRef.current.get(collectionName) ||
          new Set<string>(readStoredList<string>(`omk_cloud_ids_${cloudUserId}_${collectionName}`));
        remoteIdsRef.current.set(collectionName, remoteIds);

        const queuedActions = liveDataRef.current.syncQueue.filter(
          (item) => item.entity === entity
        );
        const pendingDeletes = new Set(
          queuedActions
            .filter((item) => item.actionType === 'delete')
            .map((item) => getSyncActionId(item))
            .filter((id): id is string => Boolean(id))
        );
        const pendingIds = new Set(
          queuedActions
            .map((item) => getSyncActionId(item))
            .filter((id): id is string => Boolean(id))
        );
        const localById = new Map(
          getLocalRecords().map((record) => [record.id, record])
        );
        const merged = new Map(
          remoteRecords
            .filter((record) => !pendingDeletes.has(record.id))
            .map((record) => [record.id, record])
        );

        for (const [id, record] of localById) {
          if (!remoteIds.has(id) && !previousIds.has(id) && !pendingDeletes.has(id)) {
            merged.set(id, record);
          }
        }
        for (const id of pendingIds) {
          const localRecord = localById.get(id);
          if (localRecord && !pendingDeletes.has(id)) merged.set(id, localRecord);
        }
        setRecords(Array.from(merged.values()));

        if (!snapshot.metadata.fromCache) {
          localStorage.setItem(
            `omk_cloud_ids_${cloudUserId}_${collectionName}`,
            JSON.stringify(Array.from(remoteIds))
          );
          serverSnapshots.add(collectionName);
          if (serverSnapshots.size === requiredCollections.length) {
            setCloudSyncReady(true);
            setSyncError(null);
          }
        }
      },
      (error) => {
        console.error(`Unable to subscribe to Firestore collection "${collectionName}":`, error);
        serverSnapshots.delete(collectionName);
        if (active) {
          setCloudSyncReady(false);
          setSyncError(`همگام‌سازی مجموعه «${collectionName}» در Firebase ناموفق است: ${error.message}`);
        }
      }
    );

    const unsubscribe = [
      subscribeCollection('assets', 'asset', setAssets, () => liveDataRef.current.assets),
      subscribeCollection('workOrders', 'workOrder', setWorkOrders, () => liveDataRef.current.workOrders),
      subscribeCollection('preventiveTasks', 'preventiveTask', setPreventiveTasks, () => liveDataRef.current.preventiveTasks),
      subscribeCollection('spareParts', 'sparePart', setSpareParts, () => liveDataRef.current.spareParts),
      subscribeCollection('incidents', 'incident', setIncidents, () => liveDataRef.current.incidents),
      subscribeCollection('sitePMPlans', 'sitePMPlan', setSitePMPlans, () => liveDataRef.current.sitePMPlans),
      subscribeCollection('fuelRecords', 'fuelRecord', setFuelRecords, () => liveDataRef.current.fuelRecords),
      subscribeCollection('dailyLogs', 'dailyLog', setDailyLogs, () => liveDataRef.current.dailyLogs),
      subscribeCollection('attendance', 'attendance', setAttendanceRecords, () => liveDataRef.current.attendanceRecords),
      subscribeCollection('leaveRequests', 'leaveRequest', setLeaveRequests, () => liveDataRef.current.leaveRequests),
      subscribeCollection('fleetDocuments', 'fleetDocument', setFleetDocuments, () => liveDataRef.current.fleetDocuments),
      subscribeCollection('handovers', 'handover', setHandovers, () => liveDataRef.current.handovers),
    ];
    const unsubscribeSettings = onSnapshot(
      doc(db, 'appConfig', 'shared'),
      { includeMetadataChanges: true },
      (snapshot) => {
        sharedConfigExistsRef.current = snapshot.exists();
        const pendingSettings = liveDataRef.current.syncQueue
          .filter((item) => item.entity === 'settings' && item.actionType !== 'delete')
          .reduce<Record<string, unknown>>((merged, item) => ({
            ...merged,
            ...(item.data && typeof item.data === 'object'
              ? item.data as Record<string, unknown>
              : {}),
          }), {});
        const settings = {
          ...(snapshot.exists() ? snapshot.data() : {}),
          ...pendingSettings,
        };
        if (snapshot.exists() || Object.keys(pendingSettings).length > 0) {
          if (typeof settings.activeWorkshop === 'string') {
            setActiveWorkshop(normalizeWorkshopName(settings.activeWorkshop));
          }
          if (typeof settings.activeProject === 'string') {
            setActiveProject(normalizeProjectName(settings.activeProject));
          }
          if (Array.isArray(settings.customWorkshops)) {
            setCustomWorkshops(
              normalizeNameList(settings.customWorkshops, [DEFAULT_WORKSHOP], normalizeWorkshopName)
            );
          }
          if (Array.isArray(settings.customProjects)) {
            setCustomProjects(
              normalizeNameList(settings.customProjects, [DEFAULT_PROJECT], normalizeProjectName)
            );
          }
          if (Array.isArray(settings.customJobTitles)) setCustomJobTitles(settings.customJobTitles);
        }
        if (!snapshot.metadata.fromCache) {
          serverSnapshots.add('sharedSettings');
          if (serverSnapshots.size === requiredCollections.length) {
            setCloudSyncReady(true);
            setSyncError(null);
          }
        }
      },
      (error) => {
        console.error('Unable to subscribe to shared app settings:', error);
        serverSnapshots.delete('sharedSettings');
        if (active) {
          setCloudSyncReady(false);
          setSyncError(`دریافت تنظیمات مشترک از Firebase ناموفق است: ${error.message}`);
        }
      }
    );

    return () => {
      active = false;
      unsubscribe.forEach((stop) => stop());
      unsubscribeSettings();
    };
  }, [cloudUserId]);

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
    const id = getSyncActionId(action);
    if (actionType === 'delete' && id) {
      const tombstone: LocalSyncTombstone = {
        entity,
        id,
        timestamp: new Date().toISOString(),
      };
      setLocalSyncTombstones((previous) =>
        previous.some((item) => item.entity === entity && item.id === id)
          ? previous.map((item) =>
              item.entity === entity && item.id === id ? tombstone : item
            )
          : [...previous, tombstone]
      );
    }
    const collectionName = SYNC_COLLECTIONS[entity];
    const knownRemoteIds = collectionName ? remoteIdsRef.current.get(collectionName) : undefined;
    if (actionType === 'delete' && id && collectionName && !knownRemoteIds?.has(id)) {
      setSyncQueue((previous) => {
        const hasQueuedCreate = previous.some(
          (queued) =>
            queued.entity === entity &&
            queued.actionType === 'create' &&
            getSyncActionId(queued) === id
        );
        return hasQueuedCreate
          ? previous.filter(
              (queued) => queued.entity !== entity || getSyncActionId(queued) !== id
            )
          : [...previous, action];
      });
      return;
    }
    setSyncQueue((prev) => [...prev, action]);
  }, []);

  // Safe Sync execution (preserves queue when offline!)
  const triggerSync = useCallback(async () => {
    const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (syncInProgressRef.current || isSyncing || isManualOffline || !browserOnline) {
      return { success: false, syncedCount: 0 };
    }
    if (!auth.currentUser || !cloudSyncReady) {
      return { success: false, syncedCount: 0 };
    }

    syncInProgressRef.current = true;
    setIsSyncing(true);
    try {
    let syncedCount = 0;
    const failedItems: SyncAction[] = [];
    const processedActionIds = new Set<string>();
    const collections = SYNC_COLLECTIONS;
    const entityRecords: Partial<Record<SyncAction['entity'], { id: string }[]>> = {
      asset: assets,
      workOrder: workOrders,
      sparePart: spareParts,
      preventiveTask: preventiveTasks,
      incident: incidents,
      sitePMPlan: sitePMPlans,
      fuelRecord: fuelRecords,
      dailyLog: dailyLogs,
      attendance: attendanceRecords,
      leaveRequest: leaveRequests,
      fleetDocument: fleetDocuments,
      handover: handovers,
    };
    const writeRecord = async (
      entity: SyncAction['entity'],
      record: { id: string } & Record<string, unknown>
    ) => {
      if (entity === 'settings') {
        await setDoc(doc(db, 'appConfig', 'shared'), record, { merge: true });
        sharedConfigExistsRef.current = true;
        return;
      }
      const collectionName = collections[entity];
      if (!collectionName) throw new Error(`Unknown sync entity: ${entity}`);
      let payload = record;
      if (entity === 'fleetDocument' && typeof record.fileName === 'string' && record.fileName) {
        const attachment = await loadAttachmentFromIndexedDB(record.id);
        if (attachment) {
          const path = `fleetAttachments/${record.id}`;
          await uploadBytes(storageRef(storage, path), attachment, {
            contentType: typeof record.mimeType === 'string' ? record.mimeType : undefined,
          });
          payload = { ...record, attachmentPath: path };
        } else if (typeof record.attachmentPath !== 'string' || !record.attachmentPath) {
          throw new Error(`پیوست سند ${record.fileName} در حافظهٔ محلی پیدا نشد.`);
        }
      }
      await setDoc(doc(db, collectionName, record.id), payload);
      const ids = remoteIdsRef.current.get(collectionName) || new Set<string>();
      ids.add(record.id);
      remoteIdsRef.current.set(collectionName, ids);
      localStorage.setItem(`omk_cloud_ids_${cloudUserId}_${collectionName}`, JSON.stringify(Array.from(ids)));
    };

    for (const item of syncQueue) {
      try {
        const id = getSyncActionId(item);
        const collectionName = collections[item.entity];
        if (item.actionType === 'delete') {
          if (!id || !collectionName) throw new Error(`شناسهٔ حذف برای ${item.entity} معتبر نیست.`);
          await deleteDoc(doc(db, collectionName, id));
          if (item.entity === 'fleetDocument') {
            try {
              await deleteObject(storageRef(storage, `fleetAttachments/${id}`));
            } catch (error) {
              if (!(error instanceof Error) || !error.message.includes('object-not-found')) throw error;
            }
          }
          const ids = remoteIdsRef.current.get(collectionName) || new Set<string>();
          ids.delete(id);
          remoteIdsRef.current.set(collectionName, ids);
          localStorage.setItem(`omk_cloud_ids_${cloudUserId}_${collectionName}`, JSON.stringify(Array.from(ids)));
        } else if (item.entity === 'settings') {
          await setDoc(doc(db, 'appConfig', 'shared'), item.data as Record<string, unknown>, { merge: true });
        } else {
          if (!collectionName || !id) throw new Error(`شناسهٔ همگام‌سازی برای ${item.entity} معتبر نیست.`);
          const current = entityRecords[item.entity]?.find((record) => record.id === id);
          const queuedRecord = item.actionType === 'create' &&
            item.data && typeof item.data === 'object' && 'id' in item.data
              ? item.data as { id: string } & Record<string, unknown>
              : undefined;
          const record = current || queuedRecord;
          if (!record) throw new Error(`نسخهٔ کامل رکورد ${id} برای همگام‌سازی پیدا نشد.`);
          await writeRecord(item.entity, record as { id: string } & Record<string, unknown>);
        }
        syncedCount++;
        processedActionIds.add(item.id);
      } catch (itemErr) {
        console.warn(`Sync failed; keeping "${item.description}" in the local queue.`, itemErr);
        failedItems.push(item);
      }
    }

    setSyncQueue((current) => current.filter((item) => !processedActionIds.has(item.id)));
    for (const item of failedItems) {
      setSyncError(`همگام‌سازی ناموفق: ${item.description}`);
    }

    const migrationKey = `omk_cloud_migration_v1_${cloudUserId}`;
    let migrationFailed = false;
    if (!localStorage.getItem(migrationKey)) {
      const migrations: Array<[SyncAction['entity'], string, { id: string }[]]> = [
        ['asset', 'assets', assets],
        ['workOrder', 'workOrders', workOrders],
        ['preventiveTask', 'preventiveTasks', preventiveTasks],
        ['sparePart', 'spareParts', spareParts],
        ['incident', 'incidents', incidents],
        ['sitePMPlan', 'sitePMPlans', sitePMPlans],
        ['fuelRecord', 'fuelRecords', fuelRecords],
        ['dailyLog', 'dailyLogs', dailyLogs],
        ['attendance', 'attendance', attendanceRecords],
        ['leaveRequest', 'leaveRequests', leaveRequests],
        ['fleetDocument', 'fleetDocuments', fleetDocuments],
        ['handover', 'handovers', handovers],
      ];
      for (const [entity, collectionName, records] of migrations) {
        const remoteIds = remoteIdsRef.current.get(collectionName) || new Set<string>();
        for (const record of records) {
          if (remoteIds.has(record.id)) continue;
          try {
            await writeRecord(
              entity,
              record as { id: string } & Record<string, unknown>
            );
            syncedCount++;
          } catch (error) {
            migrationFailed = true;
            console.error(`Unable to migrate local ${entity} record ${record.id}:`, error);
          }
        }
      }
      if (!sharedConfigExistsRef.current) {
        try {
          await writeRecord('settings', {
            id: 'shared',
            activeWorkshop,
            activeProject,
            customWorkshops,
            customProjects,
            customJobTitles,
          });
        } catch (error) {
          migrationFailed = true;
          console.error('Unable to initialize shared application settings:', error);
        }
      }
      if (!migrationFailed && failedItems.length === 0) {
        localStorage.setItem(migrationKey, '1');
      } else {
        setSyncError('مهاجرت داده‌های محلی کامل نشد؛ اتصال و مجوزهای Firestore/Storage را بررسی کنید.');
      }
    }

    const syncSucceeded = failedItems.length === 0 && !migrationFailed;
    if (syncSucceeded) {
      const nowStr = new Date().toLocaleTimeString('fa-IR') + ' - ' + new Date().toLocaleDateString('fa-IR');
      setLastSyncTime(nowStr);
      localStorage.setItem('aranet_last_sync_time', nowStr);
      setSyncError(null);
    }
    return { success: syncSucceeded, syncedCount };
    } catch (error) {
      console.error('Unexpected error while synchronizing local data:', error);
      setSyncError(`خطای پیش‌بینی‌نشده در همگام‌سازی: ${error instanceof Error ? error.message : String(error)}`);
      return { success: false, syncedCount: 0 };
    } finally {
      setIsSyncing(false);
      syncInProgressRef.current = false;
    }
  }, [
    isSyncing,
    isManualOffline,
    syncQueue,
    cloudSyncReady,
    cloudUserId,
    assets,
    workOrders,
    spareParts,
    preventiveTasks,
    incidents,
    sitePMPlans,
    fuelRecords,
    dailyLogs,
    attendanceRecords,
    leaveRequests,
    fleetDocuments,
    handovers,
    activeWorkshop,
    activeProject,
    customWorkshops,
    customProjects,
    customJobTitles
  ]);

  useEffect(() => {
    if (!cloudSyncReady || !isOnline) {
      lastAutoSyncKeyRef.current = null;
      return;
    }
    if (!auth.currentUser || !cloudUserId) return;
    const needsMigration = !localStorage.getItem(`omk_cloud_migration_v1_${cloudUserId}`);
    if (syncQueue.length === 0 && !needsMigration) return;
    const pendingKey = syncQueue.map((item) => item.id).join('|');
    const queueKey = `${cloudUserId}:${pendingKey || 'migration'}`;
    if (lastAutoSyncKeyRef.current === queueKey) return;
    lastAutoSyncKeyRef.current = queueKey;
    void triggerSync();
  }, [cloudSyncReady, isOnline, cloudUserId, syncQueue, triggerSync]);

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
        nextAssets.forEach((asset) => {
          if (assets.find((current) => current.id === asset.id) !== asset) {
            enqueueAction(
              'asset',
              'update',
              `بروزرسانی مشخصات فنی دستگاه ${asset.code} از کاتالوگ`,
              asset
            );
          }
        });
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
    const cleanWorkshop = normalizeWorkshopName(workshopLocation.trim());
    const cleanProject = projectName ? normalizeProjectName(projectName.trim()) : undefined;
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
    const cleanWorkshop = normalizeWorkshopName(workshop.trim());
    const cleanProject = normalizeProjectName(project.trim());
    if (cleanWorkshop) {
      setActiveWorkshop(normalizeWorkshopName(cleanWorkshop));
      if (!customWorkshops.includes(cleanWorkshop)) {
        setCustomWorkshops((prev) => [cleanWorkshop, ...prev]);
      }
    }
    if (cleanProject) {
      setActiveProject(normalizeProjectName(cleanProject));
      if (!customProjects.includes(cleanProject)) {
        setCustomProjects((prev) => [cleanProject, ...prev]);
      }
    }
    if (applyToAssetIds && applyToAssetIds.length > 0 && cleanWorkshop) {
      transferAssetsSite(applyToAssetIds, cleanWorkshop, cleanProject || activeProject);
    }
    enqueueAction('settings', 'update', 'به‌روزرسانی کارگاه و پروژهٔ فعال', {
      activeWorkshop: cleanWorkshop || activeWorkshop,
      activeProject: cleanProject || activeProject,
      customWorkshops: cleanWorkshop && !customWorkshops.includes(cleanWorkshop)
        ? [cleanWorkshop, ...customWorkshops]
        : customWorkshops,
      customProjects: cleanProject && !customProjects.includes(cleanProject)
        ? [cleanProject, ...customProjects]
        : customProjects,
      customJobTitles,
    });
  };

  const addCustomJobTitle = (title: string): boolean => {
    if (
      !isLocallyAuthenticated ||
      currentUser?.role !== 'مدیر ارشد نت و نگهداری'
    ) return false;
    const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > 100) return false;
    if (customJobTitles.some((item) => item.toLocaleLowerCase() === cleanTitle.toLocaleLowerCase())) {
      return false;
    }
    const next = [cleanTitle, ...customJobTitles];
    setCustomJobTitles(next);
    enqueueAction('settings', 'update', `تعریف عنوان شغلی ${cleanTitle}`, {
      activeWorkshop,
      activeProject,
      customWorkshops,
      customProjects,
      customJobTitles: next,
    });
    return true;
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

    enqueueAction('sparePart', 'update', `تخصیص ${quantity} عدد ${part.name} به دستور کار ${woId}`, {
      id: partId,
      woId,
      partId,
      quantity
    });
    enqueueAction('workOrder', 'update', `ثبت قطعه مصرفی در دستور کار ${woId}`, { id: woId });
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
    enqueueAction('preventiveTask', 'update', `بروزرسانی آیتم چک‌لیست در تسک ${taskId}`, {
      id: taskId,
      itemId,
      status
    });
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

    enqueueAction('workOrder', 'create', `صدور دستور کار اضطراری ${woNumber}`, newWo);
    enqueueAction('incident', 'update', `تبدیل گزارش خرابی ${inc.reportNumber} به دستور کار اضطراری ${woNumber}`, {
      id: incidentId,
      woNumber
    });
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
    const existing = attendanceRecords.find(
      (record) => record.personnelId === recordData.personnelId && record.date === recordData.date
    );
    const saved: AttendanceRecord = existing
      ? { ...existing, ...recordData, recordedAt: nowTime }
      : {
        ...recordData,
        id: `att-${recordData.personnelId}-${recordData.date}-${Date.now().toString(36)}`,
        recordedAt: nowTime
      };
    setAttendanceRecords((previous) => [
      saved,
      ...previous.filter((record) => record.id !== saved.id),
    ]);
    enqueueAction(
      'attendance',
      existing ? 'update' : 'create',
      `ثبت حضور و غیاب ${saved.personnelName} در ${saved.date}`,
      saved
    );
  };

  const bulkMarkAttendance: OfflineSyncContextType['bulkMarkAttendance'] = (date, records) => {
    records.forEach((record) => upsertAttendanceRecord({ ...record, date }));
  };

  const deleteAttendanceRecord = (id: string) => {
    setAttendanceRecords((prev) => prev.filter((r) => r.id !== id));
    enqueueAction('attendance', 'delete', `حذف رکورد حضور و غیاب ${id}`, { id });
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
    enqueueAction('leaveRequest', 'create', `ثبت درخواست مرخصی ${newReq.requestNumber}`, newReq);
  };

  const updateLeaveRequestStatus: OfflineSyncContextType['updateLeaveRequestStatus'] = (
    id,
    status,
    approvedBy
  ) => {
    const target = leaveRequests.find((l) => l.id === id);
    if (!target) return;
    const updatedRequest: LeaveRequest = {
      ...target,
      status,
      approvedBy: approvedBy || target.approvedBy || 'مدیریت نت OMK'
    };
    setLeaveRequests((prev) =>
      prev.map((leave) => (leave.id === id ? updatedRequest : leave))
    );
    enqueueAction('leaveRequest', 'update', `به‌روزرسانی وضعیت مرخصی ${target.requestNumber}`, updatedRequest);

    if (target && status === 'approved') {
      const dates = enumerateISODates(target.startDate, target.endDate);
      const attStatus =
        target.leaveType === 'sick'
          ? 'sick_leave'
          : target.leaveType === 'mission'
          ? 'mission'
          : 'leave';
      dates.forEach((date) => {
        upsertAttendanceRecord({
          personnelId: target.personnelId,
          personnelName: target.personnelName,
          personnelCode: target.personnelCode,
          role: target.role,
          workshopLocation: target.workshopLocation,
          date,
          status: attStatus,
          leaveType: target.leaveType,
          note: `ثبت خودکار از ${target.requestNumber}: ${target.reason}`,
        });
      });
    }
  };

  const deleteLeaveRequest = (id: string) => {
    const target = leaveRequests.find((leave) => leave.id === id);
    setLeaveRequests((prev) => prev.filter((l) => l.id !== id));
    enqueueAction('leaveRequest', 'delete', `حذف درخواست مرخصی ${target?.requestNumber || id}`, { id });
  };

  const addFleetDocument = (record: FleetDocumentRecord) => {
    setFleetDocuments((previous) => [record, ...previous.filter((item) => item.id !== record.id)]);
    enqueueAction('fleetDocument', 'create', `ثبت سند ناوگان: ${record.title}`, record);
  };

  const deleteFleetDocument = (id: string) => {
    const record = fleetDocuments.find((item) => item.id === id);
    setFleetDocuments((previous) => previous.filter((item) => item.id !== id));
    enqueueAction('fleetDocument', 'delete', `حذف سند ناوگان ${record?.title || id}`, { id });
  };

  const addHandover = (record: DriverHandoverRecord) => {
    setHandovers((previous) => [record, ...previous.filter((item) => item.id !== record.id)]);
    enqueueAction('handover', 'create', `ثبت تحویل دستگاه ${record.assetCode} به ${record.toDriver}`, record);
  };

  const createLocalSyncSnapshot = useCallback(async () => {
    let savedUsers = initialUsers;
    try {
      const saved = localStorage.getItem('aranet_cmms_users');
      if (saved) savedUsers = JSON.parse(saved) as typeof savedUsers;
    } catch (error) {
      console.error('Unable to read saved users for local sync:', error);
    }
    const snapshot = {
      version: '3.0',
      deviceId: getLocalSyncDeviceId(),
      exportedAt: new Date().toISOString(),
      activeWorkshop,
      activeProject,
      customWorkshops,
      customProjects,
      customJobTitles,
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
      fleetDocuments,
      handovers,
      syncQueue,
      tombstones: localSyncTombstones,
      attachments: await exportAttachmentsFromIndexedDB(),
    };
    return JSON.stringify(snapshot);
  }, [
    activeWorkshop,
    activeProject,
    customWorkshops,
    customProjects,
    customJobTitles,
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
    fleetDocuments,
    handovers,
    syncQueue,
    localSyncTombstones,
  ]);

  const exportDatabaseJSON = async () => {
    const json = await createLocalSyncSnapshot();
    const blob = new Blob([JSON.stringify(JSON.parse(json), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OMK-CMMS-Backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importDatabaseJSON = async (jsonString: string): Promise<boolean> => {
    try {
      const parsed: unknown = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') throw new Error('Backup payload is invalid');
      const data = parsed as Record<string, unknown>;
      if (typeof data.activeWorkshop === 'string') {
        setActiveWorkshop(normalizeWorkshopName(data.activeWorkshop));
      }
      if (typeof data.activeProject === 'string') {
        setActiveProject(normalizeProjectName(data.activeProject));
      }
      if (Array.isArray(data.customWorkshops)) {
        setCustomWorkshops(
          normalizeNameList(data.customWorkshops, [DEFAULT_WORKSHOP], normalizeWorkshopName)
        );
      }
      if (Array.isArray(data.customProjects)) {
        setCustomProjects(
          normalizeNameList(data.customProjects, [DEFAULT_PROJECT], normalizeProjectName)
        );
      }
      if (Array.isArray(data.customJobTitles)) setCustomJobTitles(data.customJobTitles as string[]);
      if (Array.isArray(data.users)) {
        localStorage.setItem('aranet_cmms_users', JSON.stringify(data.users));
        window.dispatchEvent(new CustomEvent('omk:users-imported', { detail: data.users }));
      }
      if (Array.isArray(data.assets)) {
        setAssets((data.assets as MachineryAsset[]).map(normalizeSiteAsset));
      }
      if (Array.isArray(data.workOrders)) setWorkOrders(data.workOrders as WorkOrder[]);
      if (Array.isArray(data.preventiveTasks)) setPreventiveTasks(data.preventiveTasks as PreventiveTask[]);
      if (Array.isArray(data.sitePMPlans)) setSitePMPlans(data.sitePMPlans as SiteServicePlan[]);
      if (Array.isArray(data.spareParts)) setSpareParts(data.spareParts as SparePart[]);
      if (Array.isArray(data.incidents)) {
        setIncidents((data.incidents as IncidentReport[]).map(normalizeSiteRecord));
      }
      if (Array.isArray(data.fuelRecords)) setFuelRecords(data.fuelRecords as FuelRecord[]);
      if (Array.isArray(data.dailyLogs)) {
        setDailyLogs((data.dailyLogs as DailyMeterLog[]).map(normalizeSiteRecord));
      }
      if (Array.isArray(data.attendanceRecords)) {
        setAttendanceRecords((data.attendanceRecords as AttendanceRecord[]).map(normalizeSiteRecord));
      }
      if (Array.isArray(data.leaveRequests)) {
        setLeaveRequests((data.leaveRequests as LeaveRequest[]).map(normalizeSiteRecord));
      }
      if (Array.isArray(data.fleetDocuments)) setFleetDocuments(data.fleetDocuments as FleetDocumentRecord[]);
      if (Array.isArray(data.handovers)) {
        setHandovers((data.handovers as DriverHandoverRecord[]).map(normalizeSiteRecord));
      }
      if (Array.isArray(data.syncQueue)) setSyncQueue(data.syncQueue as SyncAction[]);
      if (Array.isArray(data.tombstones)) setLocalSyncTombstones(data.tombstones as LocalSyncTombstone[]);
      if (Array.isArray(data.attachments)) {
        await importAttachmentsToIndexedDB(data.attachments as AttachmentArchiveItem[]);
      }
      return true;
    } catch (error) {
      console.error('Import failed:', error);
      return false;
    }
  };

  const mergeDatabaseJSON = async (
    jsonString: string
  ): Promise<{ success: boolean; conflictCount: number; error?: string }> => {
    try {
      const parsed: unknown = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') throw new Error('Backup payload is invalid');
      const data = parsed as Record<string, unknown>;
      const sourceId = typeof data.deviceId === 'string' ? data.deviceId : 'flash-drive';
      let conflictCount = 0;
      const mergeList = <T,>(
        current: T[],
        incoming: unknown
      ): T[] => {
        const merged = mergeRecordLists(current, incoming, sourceId);
        conflictCount += merged.conflictCount;
        return merged.records as T[];
      };

      const mergedTombstones = [
        ...localSyncTombstones,
        ...(Array.isArray(data.tombstones) ? data.tombstones as LocalSyncTombstone[] : []),
      ].reduce<LocalSyncTombstone[]>((all, tombstone) => {
        if (
          !tombstone ||
          typeof tombstone.entity !== 'string' ||
          typeof tombstone.id !== 'string' ||
          typeof tombstone.timestamp !== 'string'
        ) return all;
        const index = all.findIndex((item) => item.entity === tombstone.entity && item.id === tombstone.id);
        if (index >= 0) all[index] = tombstone;
        else all.push(tombstone);
        return all;
      }, []);
      const deleted = new Set(mergedTombstones.map((item) => `${item.entity}:${item.id}`));
      const mergeAndApplyDeletes = <T extends { id: string }>(
        current: T[],
        incoming: unknown,
        entity: SyncAction['entity']
      ): T[] =>
        mergeList<T>(current, incoming).filter(
          (item) => !deleted.has(`${entity}:${item.id}`)
        );

      let existingUsers = initialUsers;
      try {
        const saved = localStorage.getItem('aranet_cmms_users');
        if (saved) existingUsers = JSON.parse(saved) as typeof initialUsers;
      } catch (error) {
        console.error('Unable to read local personnel records for merging:', error);
      }
      const mergedUsers = mergeAndApplyDeletes(existingUsers, data.users, 'user');
      const mergedAssets = mergeAndApplyDeletes(assets, data.assets, 'asset').map(normalizeSiteAsset);
      const mergedWorkOrders = mergeAndApplyDeletes(workOrders, data.workOrders, 'workOrder');
      const mergedPreventive = mergeAndApplyDeletes(preventiveTasks, data.preventiveTasks, 'preventiveTask');
      const mergedSitePM = mergeAndApplyDeletes(sitePMPlans, data.sitePMPlans, 'sitePMPlan');
      const mergedSpareParts = mergeAndApplyDeletes(spareParts, data.spareParts, 'sparePart');
      const mergedIncidents = mergeAndApplyDeletes(incidents, data.incidents, 'incident');
      const mergedFuel = mergeAndApplyDeletes(fuelRecords, data.fuelRecords, 'fuelRecord');
      const mergedLogs = mergeAndApplyDeletes(dailyLogs, data.dailyLogs, 'dailyLog');
      const mergedAttendance = mergeAndApplyDeletes(attendanceRecords, data.attendanceRecords, 'attendance');
      const mergedLeaves = mergeAndApplyDeletes(leaveRequests, data.leaveRequests, 'leaveRequest');
      const mergedFleetDocs = mergeAndApplyDeletes(fleetDocuments, data.fleetDocuments, 'fleetDocument');
      const mergedHandovers = mergeAndApplyDeletes(handovers, data.handovers, 'handover');

      localStorage.setItem('aranet_cmms_users', JSON.stringify(mergedUsers));
      window.dispatchEvent(new CustomEvent('omk:users-imported', { detail: mergedUsers }));
      setAssets(mergedAssets);
      setWorkOrders(mergedWorkOrders);
      setPreventiveTasks(mergedPreventive);
      setSitePMPlans(mergedSitePM);
      setSpareParts(mergedSpareParts);
      setIncidents(mergedIncidents.map(normalizeSiteRecord));
      setFuelRecords(mergedFuel);
      setDailyLogs(mergedLogs.map(normalizeSiteRecord));
      setAttendanceRecords(mergedAttendance.map(normalizeSiteRecord));
      setLeaveRequests(mergedLeaves.map(normalizeSiteRecord));
      setFleetDocuments(mergedFleetDocs);
      setHandovers(mergedHandovers.map(normalizeSiteRecord));
      setLocalSyncTombstones(mergedTombstones);
      if (typeof data.activeWorkshop === 'string') {
        setActiveWorkshop(normalizeWorkshopName(data.activeWorkshop));
      }
      if (typeof data.activeProject === 'string') {
        setActiveProject(normalizeProjectName(data.activeProject));
      }

      const unionStrings = (current: string[], incoming: unknown): string[] =>
        Array.from(new Set([
          ...current,
          ...(Array.isArray(incoming)
            ? incoming.filter((item): item is string => typeof item === 'string')
            : []),
        ]));
      setCustomWorkshops(
        normalizeNameList(
          unionStrings(customWorkshops, data.customWorkshops),
          [DEFAULT_WORKSHOP],
          normalizeWorkshopName
        )
      );
      setCustomProjects(
        normalizeNameList(
          unionStrings(customProjects, data.customProjects),
          [DEFAULT_PROJECT],
          normalizeProjectName
        )
      );
      setCustomJobTitles(unionStrings(customJobTitles, data.customJobTitles));
      const incomingQueue = Array.isArray(data.syncQueue) ? data.syncQueue as SyncAction[] : [];
      setSyncQueue((current) => Array.from(
        new Map([...current, ...incomingQueue].map((item) => [item.id, item])).values()
      ));

      if (Array.isArray(data.attachments)) {
        const localAttachments = await exportAttachmentsFromIndexedDB();
        const mergedAttachments = mergeAttachmentArchives(
          localAttachments,
          data.attachments as AttachmentArchiveItem[],
          sourceId
        );
        conflictCount += mergedAttachments.conflictCount;
        await importAttachmentsToIndexedDB(mergedAttachments.attachments);
      }
      return { success: true, conflictCount };
    } catch (error) {
      console.error('Local data merge failed:', error);
      return {
        success: false,
        conflictCount: 0,
        error: error instanceof Error ? error.message : 'ادغام اطلاعات ناموفق بود.',
      };
    }
  };

  const applyLocalSyncSnapshot = (jsonString: string) => importDatabaseJSON(jsonString);

  const configureLocalPeer = async (baseUrl: string, pairingKey: string) => {
    const config = { baseUrl: baseUrl.trim().replace(/\/+$/g, ''), pairingKey: pairingKey.trim() };
    if (!/^[A-Za-z0-9_-]{43}$/.test(config.pairingKey)) {
      return { success: false, error: 'کد جفت‌سازی باید کلید ۴۳ نویسه‌ای نمایش‌داده‌شده در Windows باشد.' };
    }
    try {
      await testLocalSyncHost(config.baseUrl);
      localStorage.setItem(LOCAL_PEER_CONFIG_KEY, JSON.stringify(config));
      setLocalPeerConfig(config);
      setLocalPeerSyncStatus({
        isSyncing: false,
        lastSuccess: null,
        error: null,
        conflictCount: 0,
      });
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'اتصال به میزبان محلی ناموفق بود.',
      };
    }
  };

  const clearLocalPeer = () => {
    localStorage.removeItem(LOCAL_PEER_CONFIG_KEY);
    setLocalPeerConfig(null);
    setLocalPeerSyncStatus({
      isSyncing: false,
      lastSuccess: null,
      error: null,
      conflictCount: 0,
    });
  };

  const synchronizeLocalPeer = async () => {
    if (!isLocallyAuthenticated) {
      return { success: false, error: 'برای همگام‌سازی محلی ابتدا با PIN وارد شوید.' };
    }
    if (!localPeerConfig) {
      return { success: false, error: 'میزبان Windows هنوز تنظیم نشده است.' };
    }
    if (Capacitor.getPlatform() !== 'android') {
      return { success: false, error: 'همگام‌سازی به‌عنوان کارخواه فقط در برنامهٔ Android فعال است.' };
    }
    if (localPeerSyncInProgressRef.current) {
      return { success: false, error: 'همگام‌سازی محلی دیگری در حال اجراست.' };
    }

    localPeerSyncInProgressRef.current = true;
    setLocalPeerSyncStatus((previous) => ({ ...previous, isSyncing: true, error: null }));
    try {
      const localSnapshot = await createLocalSyncSnapshot();
      const hostSnapshot = await synchronizeWithLocalHost(
        localPeerConfig.baseUrl,
        localPeerConfig.pairingKey,
        localSnapshot
      );
      if (!(await applyLocalSyncSnapshot(hostSnapshot))) {
        throw new Error('دادهٔ دریافت‌شده از میزبان قابل ذخیره‌سازی نبود.');
      }
      const lastSuccess = new Date().toISOString();
      const parsedHostSnapshot = JSON.parse(hostSnapshot) as { syncConflictCount?: unknown };
      const conflictCount =
        typeof parsedHostSnapshot.syncConflictCount === 'number'
          ? parsedHostSnapshot.syncConflictCount
          : 0;
      setLocalPeerSyncStatus({ isSyncing: false, lastSuccess, error: null, conflictCount });
      return { success: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'همگام‌سازی محلی ناموفق بود.';
      setLocalPeerSyncStatus((previous) => ({ ...previous, isSyncing: false, error: message }));
      return { success: false, error: message };
    } finally {
      localPeerSyncInProgressRef.current = false;
    }
  };

  const localPeerSyncRunnerRef = useRef(synchronizeLocalPeer);
  localPeerSyncRunnerRef.current = synchronizeLocalPeer;

  useEffect(() => {
    if (
      Capacitor.getPlatform() !== 'android' ||
      !localPeerConfig ||
      !isLocallyAuthenticated
    ) return;

    void localPeerSyncRunnerRef.current();
    const interval = window.setInterval(
      () => void localPeerSyncRunnerRef.current(),
      20_000
    );
    return () => window.clearInterval(interval);
  }, [localPeerConfig, isLocallyAuthenticated]);

  useEffect(() => {
    if (!window.electronAPI) return;
    const unsubscribe = window.electronAPI.onLocalSyncSnapshot((snapshot) => {
      void applyLocalSyncSnapshot(snapshot).then((success) => {
        if (!success) {
          setSyncError('دریافت داده از همگام‌سازی محلی Windows ناموفق بود.');
        }
      });
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!window.electronAPI || !isLocallyAuthenticated) return;
    let active = true;
    void createLocalSyncSnapshot()
      .then((snapshot) => {
        if (active) return window.electronAPI?.updateLocalSyncSnapshot(snapshot);
      })
      .catch((error: unknown) => {
        console.error('Unable to publish the Windows local sync snapshot:', error);
      });
    return () => {
      active = false;
    };
  }, [
    isLocallyAuthenticated,
    createLocalSyncSnapshot,
  ]);

  useEffect(() => {
    if (!window.electronAPI || !isLocallyAuthenticated) return;
    const publishUsers = () => {
      void createLocalSyncSnapshot()
        .then((snapshot) => window.electronAPI?.updateLocalSyncSnapshot(snapshot))
        .catch((error: unknown) => {
          console.error('Unable to publish local personnel changes:', error);
        });
    };
    window.addEventListener('omk:local-users-changed', publishUsers);
    return () => window.removeEventListener('omk:local-users-changed', publishUsers);
  }, [isLocallyAuthenticated, createLocalSyncSnapshot]);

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
        cloudSyncReady,
        syncError,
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
        fleetDocuments,
        handovers,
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
        customJobTitles,
        addCustomJobTitle,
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
        addFleetDocument,
        deleteFleetDocument,
        addHandover,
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
        mergeDatabaseJSON,
        createLocalSyncSnapshot,
        applyLocalSyncSnapshot,
        localPeerConfig,
        localPeerSyncStatus,
        configureLocalPeer,
        clearLocalPeer,
        synchronizeLocalPeer,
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
