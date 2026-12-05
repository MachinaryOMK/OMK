import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User, UserRole } from '../types';
import { initialUsers } from '../data/initialData';
import { DEFAULT_WORKSHOP, normalizeWorkshopName } from '../constants/site';
import { auth, db } from '../firebase';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseProfile,
  GoogleAuthProvider,
  type User as FirebaseUser,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import avatarFleetDirector from '../assets/images/avatar_fleet_director_1795008761098.jpg';
import avatarTechMech from '../assets/images/avatar_tech_mech_1795008758693.jpg';

interface AddPersonnelInput {
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  company?: string;
  department?: string;
  avatarUrl?: string;
  personnelCode?: string;
  nationalId?: string;
  workshopLocation?: string;
  shift?: User['shift'];
  employmentStatus?: User['employmentStatus'];
  leaveBalanceDays?: number;
}

interface PersonnelSyncAction {
  id: string;
  type: 'upsert' | 'delete';
  userId: string;
  user?: User;
}

interface LocalCredential {
  userId: string;
  personnelCode: string;
  salt: string;
  hash: string;
}

interface LocalLoginAccount {
  id: string;
  fullName: string;
  personnelCode: string;
  role: UserRole;
}

interface AuthContextType {
  currentUser: User | null;
  cloudUser: User | null;
  isAuthenticated: boolean;
  isLocallyAuthenticated: boolean;
  authReady: boolean;
  localAccessConfigured: boolean;
  localLoginAccounts: LocalLoginAccount[];
  users: User[];
  personnelSyncError: string | null;
  loginWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  loginWithLocalPin: (personnelCode: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  setupLocalAdministrator: (pin: string) => Promise<{ success: boolean; error?: string }>;
  setLocalPin: (userId: string, pin: string, personnelCode?: string) => Promise<{ success: boolean; error?: string }>;
  registerWithEmail: (data: {
    fullName: string;
    email: string;
    password?: string;
    phone: string;
    company?: string;
    department?: string;
  }) => Promise<{ success: boolean; error?: string; warning?: string }>;
  loginWithSocial: (provider: 'google' | 'facebook') => Promise<void>;
  updateProfile: (updatedData: Partial<User>) => Promise<boolean>;
  addPersonnel: (data: AddPersonnelInput) => { success: boolean; error?: string; user?: User };
  updatePersonnel: (id: string, updatedData: Partial<User>) => boolean;
  deletePersonnel: (id: string) => { success: boolean; error?: string };
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const sanitizeAvatarUrl = (url?: string, fallback: string = avatarFleetDirector): string => {
  if (url === '') return '';
  if (!url || url.includes('unsplash.com')) {
    return fallback;
  }
  return url;
};

const sanitizeUser = (user: User, index = 0): User => {
  const defaultUser = initialUsers[index];
  const defaultByIdx = defaultUser?.avatarUrl || avatarFleetDirector;
  return {
    ...user,
    company: user.company?.includes('آرانت') ? 'صنایع ماشین‌آلات صنعتی OMK' : user.company,
    avatarUrl: sanitizeAvatarUrl(user.avatarUrl, defaultByIdx),
    personnelCode: user.personnelCode || defaultUser?.personnelCode || `OMK-${101 + index}`,
    workshopLocation: normalizeWorkshopName(
      user.workshopLocation || defaultUser?.workshopLocation || DEFAULT_WORKSHOP
    ),
    shift: user.shift || defaultUser?.shift || 'morning',
    employmentStatus: user.employmentStatus || defaultUser?.employmentStatus || 'active',
    leaveBalanceDays:
      typeof user.leaveBalanceDays === 'number'
        ? user.leaveBalanceDays
        : defaultUser?.leaveBalanceDays ?? 24
  };
};

const PERSONNEL_SEED_KEY = 'omk_personnel_seed_v3';
const PERSONNEL_SYNC_QUEUE_KEY = 'omk_personnel_sync_queue_v1';
const LOCAL_CREDENTIALS_KEY = 'omk_local_credentials_v1';
const LOCAL_ADMIN_ID = 'local-admin-behnam';
const LOCAL_ADMIN_CODE = 'OMK-ADM';
const LOCAL_PIN_MIN_LENGTH = 5;
const LOCAL_PIN_MAX_LENGTH = 12;

const readLocalCredentials = (): LocalCredential[] => {
  try {
    const saved = localStorage.getItem(LOCAL_CREDENTIALS_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is LocalCredential =>
            typeof item?.userId === 'string' &&
            typeof item?.personnelCode === 'string' &&
            typeof item?.salt === 'string' &&
            typeof item?.hash === 'string'
        )
      : [];
  } catch (error) {
    console.error('Unable to load local access credentials:', error);
    return [];
  }
};

const bytesToHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const hexToBytes = (hex: string): Uint8Array =>
  Uint8Array.from(hex.match(/.{2}/g) || [], (byte) => Number.parseInt(byte, 16));

const hashLocalPin = async (pin: string, salt: Uint8Array): Promise<string> => {
  if (!globalThis.crypto?.subtle) {
    throw new Error('مرورگر این دستگاه از ذخیره‌سازی امن PIN پشتیبانی نمی‌کند.');
  }
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBuffer, iterations: 310000, hash: 'SHA-256' },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
};

const matchesHash = (left: string, right: string): boolean => {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
};

const isUserRole = (value: unknown): value is UserRole =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.length <= 100;

const stringField = (
  record: Record<string, unknown> | undefined,
  key: string
): string | undefined =>
  typeof record?.[key] === 'string' ? (record[key] as string) : undefined;

const isConfiguredAdmin = (): boolean =>
  Boolean(
    auth.currentUser?.emailVerified &&
      auth.currentUser.email?.trim().toLowerCase() === 'omk.machinary@gmail.com'
  );

const readPersonnelSyncQueue = (): PersonnelSyncAction[] => {
  try {
    const saved = localStorage.getItem(PERSONNEL_SYNC_QUEUE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed as PersonnelSyncAction[] : [];
  } catch (error) {
    console.error('Unable to load pending personnel synchronization actions:', error);
    return [];
  }
};

const serializePersonnel = (user: User): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(user).filter(([, value]) => value !== undefined)
  );

const getAuthErrorMessage = (error: unknown): string => {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String(error.code)
      : '';
  const messages: Record<string, string> = {
    'auth/email-already-in-use': 'این ایمیل قبلاً در سامانه ثبت شده است.',
    'auth/invalid-credential': 'ایمیل یا رمز عبور صحیح نیست.',
    'auth/invalid-email': 'قالب ایمیل واردشده معتبر نیست.',
    'auth/network-request-failed': 'اتصال شبکه برقرار نیست؛ اتصال اینترنت را بررسی کنید.',
    'auth/operation-not-allowed': 'ورود با این روش در تنظیمات Firebase فعال نشده است.',
    'auth/popup-closed-by-user': 'پنجرهٔ ورود پیش از تکمیل بسته شد.',
    'auth/too-many-requests': 'تلاش‌های ورود بیش از حد بوده است؛ کمی بعد دوباره امتحان کنید.',
    'auth/user-disabled': 'این حساب کاربری غیرفعال شده است.',
    'auth/user-not-found': 'حسابی با این ایمیل پیدا نشد.',
    'auth/weak-password': 'رمز عبور باید حداقل ۶ نویسه داشته باشد.',
    'auth/wrong-password': 'ایمیل یا رمز عبور صحیح نیست.',
  };
  return messages[code] || (error instanceof Error ? error.message : 'خطا در احراز هویت کاربر.');
};

const createAuthenticatedUser = (
  firebaseUser: FirebaseUser,
  profile: Record<string, unknown> | undefined,
  fallback: User | undefined
): User => {
  const email = firebaseUser.email || fallback?.email || '';
  const isConfiguredAdmin =
    firebaseUser.emailVerified &&
    email.trim().toLowerCase() === 'omk.machinary@gmail.com';
  return {
    id: firebaseUser.uid,
    personnelCode: stringField(profile, 'personnelCode') || fallback?.personnelCode || 'OMK-101',
    fullName:
      (isConfiguredAdmin ? 'Behnam Zakeri' : undefined) ||
      firebaseUser.displayName ||
      stringField(profile, 'fullName') ||
      fallback?.fullName ||
      email.split('@')[0] ||
      'کاربر OMK',
    email,
    phone: stringField(profile, 'phone') || fallback?.phone || '',
    role: isConfiguredAdmin
      ? 'مدیر ارشد نت و نگهداری'
      : isUserRole(profile?.role)
        ? profile.role
        : 'تکنسین فنی نت',
    company:
      stringField(profile, 'company') ||
      fallback?.company ||
      'صنایع ماشین‌آلات صنعتی OMK',
    department:
      stringField(profile, 'department') ||
      fallback?.department ||
      'واحد نگهداری و تعمیرات (CMMS)',
    avatarUrl: sanitizeAvatarUrl(
      typeof profile?.avatarUrl === 'string'
        ? profile.avatarUrl
        : firebaseUser.photoURL || fallback?.avatarUrl,
      avatarFleetDirector
    ),
    provider: firebaseUser.providerData.some((item) => item.providerId === 'google.com')
      ? 'google'
      : 'email',
    createdAt:
      stringField(profile, 'createdAt') ||
      fallback?.createdAt ||
      new Date().toLocaleDateString('fa-IR'),
    workshopLocation: normalizeWorkshopName(
      stringField(profile, 'workshopLocation') ||
        fallback?.workshopLocation ||
        DEFAULT_WORKSHOP
    ),
    shift: fallback?.shift || 'morning',
    employmentStatus: fallback?.employmentStatus || 'active',
    leaveBalanceDays: fallback?.leaveBalanceDays ?? 24,
  };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('aranet_cmms_users');
      if (saved) {
        const parsed = JSON.parse(saved) as User[];
        const sanitized = parsed.map((u, i) => sanitizeUser(u, i));
        const needsSeedMerge =
          typeof localStorage !== 'undefined' && !localStorage.getItem(PERSONNEL_SEED_KEY);
        if (needsSeedMerge) {
          const existingIds = new Set(sanitized.map((u) => u.id));
          const missing = initialUsers.filter((u) => !existingIds.has(u.id));
          return [...sanitized, ...missing];
        }
        return sanitized;
      }
      return initialUsers;
    } catch {
      return initialUsers;
    }
  });

  useEffect(() => {
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(PERSONNEL_SEED_KEY)) {
      localStorage.setItem(PERSONNEL_SEED_KEY, '1');
    }
  }, []);

  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [localSessionUser, setLocalSessionUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [localCredentials, setLocalCredentials] = useState<LocalCredential[]>(readLocalCredentials);
  const currentUser = localSessionUser || cloudUser;
  const [personnelSyncQueue, setPersonnelSyncQueue] = useState<PersonnelSyncAction[]>(
    readPersonnelSyncQueue
  );
  const [personnelSyncError, setPersonnelSyncError] = useState<string | null>(null);
  const [personnelSyncRetry, setPersonnelSyncRetry] = useState(0);
  const usersRef = useRef(users);
  const personnelSyncQueueRef = useRef(personnelSyncQueue);
  const personnelSyncInProgressRef = useRef(false);
  usersRef.current = users;
  personnelSyncQueueRef.current = personnelSyncQueue;

  const enqueuePersonnelAction = (
    type: PersonnelSyncAction['type'],
    userId: string,
    user?: User
  ) => {
    const action: PersonnelSyncAction = {
      id: `personnel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      userId,
      user,
    };
    const next = [...personnelSyncQueueRef.current, action];
    personnelSyncQueueRef.current = next;
    setPersonnelSyncQueue(next);
    try {
      localStorage.setItem(PERSONNEL_SYNC_QUEUE_KEY, JSON.stringify(next));
    } catch (error) {
      console.error('Unable to persist the pending personnel change:', error);
      setPersonnelSyncError('ذخیرهٔ صف همگام‌سازی پرسنل در دستگاه ناموفق بود.');
    }
  };

  useEffect(() => {
    localStorage.setItem('aranet_cmms_users', JSON.stringify(users));
    window.dispatchEvent(new CustomEvent('omk:local-users-changed'));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(PERSONNEL_SYNC_QUEUE_KEY, JSON.stringify(personnelSyncQueue));
  }, [personnelSyncQueue]);

  useEffect(() => {
    localStorage.setItem(LOCAL_CREDENTIALS_KEY, JSON.stringify(localCredentials));
  }, [localCredentials]);

  useEffect(() => {
    const retry = () => setPersonnelSyncRetry((previous) => previous + 1);
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, []);

  useEffect(() => {
    const adminUid = auth.currentUser?.uid;
    if (!cloudUser || !adminUid || !isConfiguredAdmin()) return;

    const previousIdsKey = `omk_personnel_cloud_ids_${adminUid}`;
    const migrationKey = `omk_personnel_migration_v1_${adminUid}`;
    const unsubscribe = onSnapshot(
      collection(db, 'personnel'),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.fromCache) return;
        const previousIds = new Set<string>(
          (() => {
            try {
              const stored = localStorage.getItem(previousIdsKey);
              const parsed: unknown = stored ? JSON.parse(stored) : [];
              return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
            } catch (error) {
              console.error('Unable to load cached personnel cloud IDs:', error);
              return [];
            }
          })()
        );
        const remoteUsers = snapshot.docs.map((item, index) =>
          sanitizeUser({ ...item.data(), id: item.id } as User, index)
        );
        const remoteIds = new Set(remoteUsers.map((user) => user.id));
        const pending = personnelSyncQueueRef.current;
        const pendingDeletes = new Set(
          pending.filter((action) => action.type === 'delete').map((action) => action.userId)
        );
        const pendingUpserts = new Set(
          pending.filter((action) => action.type === 'upsert').map((action) => action.userId)
        );
        const merged = new Map(
          remoteUsers
            .filter((user) => !pendingDeletes.has(user.id))
            .map((user) => [user.id, user])
        );
        for (const user of usersRef.current) {
          if (pendingUpserts.has(user.id) || (!remoteIds.has(user.id) && !previousIds.has(user.id))) {
            merged.set(user.id, user);
          }
        }
        setUsers(Array.from(merged.values()));
        localStorage.setItem(previousIdsKey, JSON.stringify(Array.from(remoteIds)));

        if (!localStorage.getItem(migrationKey)) {
          const queuedIds = new Set(pendingUpserts);
          const missingUsers = usersRef.current.filter(
            (user) => !remoteIds.has(user.id) && !queuedIds.has(user.id)
          );
          if (missingUsers.length > 0) {
            const additions = missingUsers.map((user) => ({
                id: `personnel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                type: 'upsert' as const,
                userId: user.id,
                user,
              }));
            const next = [...personnelSyncQueueRef.current, ...additions];
            personnelSyncQueueRef.current = next;
            setPersonnelSyncQueue(next);
            localStorage.setItem(PERSONNEL_SYNC_QUEUE_KEY, JSON.stringify(next));
          }
          localStorage.setItem(migrationKey, '1');
        }
      },
      (error) => {
        console.error('Unable to synchronize personnel records from Firestore:', error);
        setPersonnelSyncError(`همگام‌سازی پرسنل از Firebase ناموفق است: ${error.message}`);
      }
    );
    return unsubscribe;
  }, [cloudUser?.id]);

  useEffect(() => {
    const adminUid = auth.currentUser?.uid;
    if (
      !cloudUser ||
      !adminUid ||
      !isConfiguredAdmin() ||
      !navigator.onLine ||
      personnelSyncQueue.length === 0 ||
      personnelSyncInProgressRef.current
    ) return;

    personnelSyncInProgressRef.current = true;
    const processedIds = new Set<string>();
    const failedActions: PersonnelSyncAction[] = [];
    void (async () => {
      try {
        for (const action of personnelSyncQueue) {
          if (auth.currentUser?.uid !== adminUid) break;
          try {
            if (action.type === 'delete') {
              await deleteDoc(doc(db, 'personnel', action.userId));
            } else if (action.user) {
              await setDoc(
                doc(db, 'personnel', action.userId),
                serializePersonnel(action.user)
              );
            } else {
              throw new Error(`Missing personnel data for ${action.userId}`);
            }
            processedIds.add(action.id);
          } catch (error) {
            console.error(`Unable to sync personnel record ${action.userId}:`, error);
            failedActions.push(action);
          }
        }
        const remaining = personnelSyncQueueRef.current.filter(
          (action) => !processedIds.has(action.id)
        );
        personnelSyncQueueRef.current = remaining;
        setPersonnelSyncQueue(remaining);
        localStorage.setItem(PERSONNEL_SYNC_QUEUE_KEY, JSON.stringify(remaining));
        setPersonnelSyncError(
          failedActions.length > 0
            ? 'برخی تغییرات پرسنلی همگام نشدند؛ اتصال و مجوزهای Firebase را بررسی کنید.'
            : null
        );
      } finally {
        personnelSyncInProgressRef.current = false;
      }
    })();
  }, [cloudUser?.id, personnelSyncQueue, personnelSyncRetry]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('aranet_cmms_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('aranet_cmms_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    let active = true;
    let latestUserId: string | null = null;
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        latestUserId = null;
        setCloudUser(null);
        setAuthReady(true);
        return;
      }
      latestUserId = firebaseUser.uid;

      void (async () => {
        const fallback = users.find(
          (user) => user.email.toLowerCase() === firebaseUser.email?.toLowerCase()
        );
        let profile: Record<string, unknown> | undefined;
        try {
          const snapshot = await getDoc(doc(db, 'users', firebaseUser.uid));
          profile = snapshot.exists() ? snapshot.data() : undefined;
        } catch (error) {
          console.warn('Unable to load the cloud user profile; using account details.', error);
        }

        if (!active || latestUserId !== firebaseUser.uid) return;
        const authenticatedUser = createAuthenticatedUser(firebaseUser, profile, fallback);
        setCloudUser(authenticatedUser);
        if (
          firebaseUser.emailVerified &&
          firebaseUser.email?.trim().toLowerCase() === 'omk.machinary@gmail.com'
        ) {
          try {
            await setDoc(doc(db, 'users', firebaseUser.uid), authenticatedUser, { merge: true });
          } catch (error) {
            console.error('Unable to persist the configured administrator profile:', error);
          }
        }
        setUsers((previous) => {
          const index = previous.findIndex((user) => user.id === authenticatedUser.id);
          if (index >= 0) {
            return previous.map((user, itemIndex) =>
              itemIndex === index ? authenticatedUser : user
            );
          }
          return [...previous, authenticatedUser];
        });
        setAuthReady(true);
      })().catch((error: unknown) => {
        console.error('Unable to restore the authenticated user profile:', error);
        setAuthReady(true);
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleImported = (e: Event) => {
      const detail = (e as CustomEvent<User[]>).detail;
      if (Array.isArray(detail) && detail.length > 0) {
        const sanitized = detail.map((u, i) => sanitizeUser(u, i));
        setUsers(sanitized);
        setLocalSessionUser((current) =>
          current ? sanitized.find((user) => user.id === current.id) || current : null
        );
        if (isConfiguredAdmin()) {
          sanitized.forEach((user) => enqueuePersonnelAction('upsert', user.id, user));
        }
      }
    };
    window.addEventListener('omk:users-imported', handleImported);
    return () => window.removeEventListener('omk:users-imported', handleImported);
  }, []);

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), pass);
      return { success: true };
    } catch (error) {
      return { success: false, error: getAuthErrorMessage(error) };
    }
  };

  const setupLocalAdministrator = async (pin: string) => {
    if (localCredentials.length > 0) {
      return { success: false, error: 'دسترسی محلی قبلاً روی این دستگاه راه‌اندازی شده است.' };
    }
    if (!/^\d+$/.test(pin) || pin.length < LOCAL_PIN_MIN_LENGTH || pin.length > LOCAL_PIN_MAX_LENGTH) {
      return {
        success: false,
        error: `PIN باید ${LOCAL_PIN_MIN_LENGTH} تا ${LOCAL_PIN_MAX_LENGTH} رقم باشد.`,
      };
    }

    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const administrator: User = {
        id: LOCAL_ADMIN_ID,
        personnelCode: LOCAL_ADMIN_CODE,
        fullName: 'Behnam Zakeri',
        email: 'behnam.zakeri@local.omk',
        phone: '',
        role: 'مدیر ارشد نت و نگهداری',
        company: 'صنایع ماشین‌آلات صنعتی OMK',
        department: 'مدیریت سامانه CMMS',
        workshopLocation: DEFAULT_WORKSHOP,
        shift: 'morning',
        employmentStatus: 'active',
        leaveBalanceDays: 26,
        avatarUrl: avatarFleetDirector,
        provider: 'email',
        createdAt: new Date().toLocaleDateString('fa-IR'),
      };
      setLocalCredentials([{
        userId: administrator.id,
        personnelCode: LOCAL_ADMIN_CODE,
        salt: bytesToHex(salt),
        hash: await hashLocalPin(pin, salt),
      }]);
      setUsers((previous) =>
        previous.some((user) => user.id === administrator.id)
          ? previous.map((user) => user.id === administrator.id ? administrator : user)
          : [...previous, administrator]
      );
      setLocalSessionUser(administrator);
      return { success: true };
    } catch (error) {
      console.error('Unable to create the local administrator account:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'راه‌اندازی ورود محلی ناموفق بود.',
      };
    }
  };

  const loginWithLocalPin = async (personnelCode: string, pin: string) => {
    const code = personnelCode.trim().toLocaleLowerCase();
    const credential = localCredentials.find(
      (item) => item.personnelCode.trim().toLocaleLowerCase() === code
    );
    if (!credential) {
      return { success: false, error: 'برای این کد پرسنلی PIN محلی تعریف نشده است.' };
    }
    if (!/^\d+$/.test(pin) || pin.length < LOCAL_PIN_MIN_LENGTH || pin.length > LOCAL_PIN_MAX_LENGTH) {
      return { success: false, error: 'کد پرسنلی یا PIN صحیح نیست.' };
    }

    try {
      const candidate = await hashLocalPin(pin, hexToBytes(credential.salt));
      if (!matchesHash(candidate, credential.hash)) {
        return { success: false, error: 'کد پرسنلی یا PIN صحیح نیست.' };
      }
      const user = users.find((item) => item.id === credential.userId);
      if (!user || user.employmentStatus === 'inactive') {
        return { success: false, error: 'حساب محلی پیدا نشد یا غیرفعال است.' };
      }
      setLocalSessionUser(user);
      return { success: true };
    } catch (error) {
      console.error('Unable to verify the local PIN:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'بررسی PIN محلی ناموفق بود.',
      };
    }
  };

  const setLocalPin = async (userId: string, pin: string, personnelCode?: string) => {
    if (localSessionUser?.role !== 'مدیر ارشد نت و نگهداری') {
      return { success: false, error: 'تنظیم PIN فقط برای مدیر محلی مجاز است.' };
    }
    const user = users.find((item) => item.id === userId);
    if (!user && !personnelCode) return { success: false, error: 'پرسنل موردنظر پیدا نشد.' };
    if (!/^\d+$/.test(pin) || pin.length < LOCAL_PIN_MIN_LENGTH || pin.length > LOCAL_PIN_MAX_LENGTH) {
      return {
        success: false,
        error: `PIN باید ${LOCAL_PIN_MIN_LENGTH} تا ${LOCAL_PIN_MAX_LENGTH} رقم باشد.`,
      };
    }

    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const credential: LocalCredential = {
        userId,
        personnelCode: personnelCode || user?.personnelCode || userId,
        salt: bytesToHex(salt),
        hash: await hashLocalPin(pin, salt),
      };
      setLocalCredentials((previous) => [
        ...previous.filter((item) => item.userId !== userId),
        credential,
      ]);
      return { success: true };
    } catch (error) {
      console.error(`Unable to set a local PIN for ${userId}:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'ذخیرهٔ PIN محلی ناموفق بود.',
      };
    }
  };

  const registerWithEmail = async (data: {
    fullName: string;
    email: string;
    password?: string;
    phone: string;
    company?: string;
    department?: string;
  }) => {
    if (!data.password || data.password.length < 6) {
      return { success: false, error: 'رمز عبور باید حداقل ۶ نویسه داشته باشد.' };
    }

    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        data.email.trim().toLowerCase(),
        data.password
      );
      let warning: string | undefined;
      try {
        await updateFirebaseProfile(credential.user, { displayName: data.fullName.trim() });
      } catch (error) {
        console.error('Account created but the Firebase display name could not be saved:', error);
        warning = 'حساب ساخته شد، اما نام نمایشی ذخیره نشد.';
      }

      const newUser: User = {
        id: credential.user.uid,
        personnelCode: `OMK-${users.length + 101}`,
        fullName: data.fullName.trim(),
        email: credential.user.email || data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        role: 'تکنسین فنی نت',
        company: data.company || 'صنایع ماشین‌آلات صنعتی OMK',
        department: data.department || 'واحد نگهداری و تعمیرات (CMMS)',
        workshopLocation: DEFAULT_WORKSHOP,
        shift: 'morning',
        employmentStatus: 'active',
        leaveBalanceDays: 26,
        avatarUrl: avatarTechMech,
        provider: 'email',
        createdAt: new Date().toLocaleDateString('fa-IR'),
      };

      setCloudUser(newUser);
      setUsers((previous) => [...previous, newUser]);
      try {
        await setDoc(doc(db, 'users', newUser.id), newUser, { merge: true });
        return { success: true, warning };
      } catch (error) {
        console.error('Account created but cloud profile could not be saved:', error);
        return {
          success: true,
          warning: [
            warning,
            'حساب ساخته شد، اما ذخیرهٔ نمایه در فضای ابری انجام نشد. اتصال و مجوزهای Firebase را بررسی کنید.',
          ].filter(Boolean).join(' '),
        };
      }
    } catch (error) {
      return { success: false, error: getAuthErrorMessage(error) };
    }
  };

  const loginWithSocial = async (provider: 'google' | 'facebook') => {
    if (provider !== 'google') {
      throw new Error('ورود با Facebook در این نسخه پیکربندی نشده است.');
    }

    try {
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      const fallback = users.find(
        (user) => user.email.toLowerCase() === credential.user.email?.toLowerCase()
      );
      let profile: Record<string, unknown> | undefined;
      try {
        const snapshot = await getDoc(doc(db, 'users', credential.user.uid));
        profile = snapshot.exists() ? snapshot.data() : undefined;
      } catch (error) {
        console.warn('Unable to load the cloud user profile after Google sign-in.', error);
      }

      const user = createAuthenticatedUser(credential.user, profile, fallback);
      setCloudUser(user);
      setUsers((previous) => {
        const existing = previous.some((item) => item.id === user.id);
        return existing
          ? previous.map((item) => (item.id === user.id ? user : item))
          : [...previous, user];
      });
      try {
        await setDoc(doc(db, 'users', user.id), user, { merge: true });
      } catch (error) {
        console.error('Google sign-in succeeded but the cloud profile could not be saved.', error);
      }
    } catch (error) {
      throw new Error(getAuthErrorMessage(error));
    }
  };

  const updateProfile = async (updatedData: Partial<User>) => {
    if (!currentUser) return false;
    const updated: User = { ...currentUser, ...updatedData };
    try {
      if (auth.currentUser?.uid === currentUser.id) {
        const authProfileUpdate: { displayName?: string; photoURL?: string | null } = {};
        if (updatedData.fullName) {
          authProfileUpdate.displayName = updatedData.fullName.trim();
        }
        if (Object.prototype.hasOwnProperty.call(updatedData, 'avatarUrl')) {
          authProfileUpdate.photoURL = updated.avatarUrl || null;
        }
        if (Object.keys(authProfileUpdate).length > 0) {
          await updateFirebaseProfile(auth.currentUser, authProfileUpdate);
        }
        await setDoc(doc(db, 'users', updated.id), updated, { merge: true });
      }
    } catch (error) {
      console.error('Unable to save the profile to Firebase:', error);
      return false;
    }
    if (localSessionUser?.id === updated.id) setLocalSessionUser(updated);
    if (cloudUser?.id === updated.id) setCloudUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    if (isConfiguredAdmin()) enqueuePersonnelAction('upsert', updated.id, updated);
    return true;
  };

  const addPersonnel = (data: AddPersonnelInput) => {
    const cleanName = data.fullName.trim();
    if (!cleanName) {
      return { success: false, error: 'نام و نام خانوادگی پرسنل الزامی است.' };
    }
    const cleanEmail = data.email.trim();
    if (cleanEmail && users.some((u) => u.email.toLowerCase() === cleanEmail.toLowerCase())) {
      return { success: false, error: 'پرسنلی با این ایمیل قبلاً ثبت شده است.' };
    }
    const code = data.personnelCode?.trim() || `OMK-${101 + users.length}`;
    if (users.some((u) => (u.personnelCode || '').toLowerCase() === code.toLowerCase())) {
      return { success: false, error: `کد پرسنلی ${code} تکراری است.` };
    }

    const newPerson: User = {
      id: 'u-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      personnelCode: code,
      nationalId: data.nationalId?.trim() || undefined,
      fullName: cleanName,
      email: cleanEmail || `${code.toLowerCase()}@omk-cmms.ir`,
      phone: data.phone.trim(),
      role: data.role,
      company: data.company?.trim() || 'صنایع ماشین‌آلات صنعتی OMK',
      department: data.department?.trim() || 'واحد نگهداری و تعمیرات (CMMS)',
      workshopLocation: normalizeWorkshopName(data.workshopLocation?.trim() || DEFAULT_WORKSHOP),
      shift: data.shift || 'morning',
      employmentStatus: data.employmentStatus || 'active',
      leaveBalanceDays: typeof data.leaveBalanceDays === 'number' ? data.leaveBalanceDays : 26,
      avatarUrl: sanitizeAvatarUrl(data.avatarUrl, avatarTechMech),
      provider: 'email',
      createdAt: new Date().toLocaleDateString('fa-IR')
    };

    setUsers((prev) => [...prev, newPerson]);
    if (isConfiguredAdmin()) enqueuePersonnelAction('upsert', newPerson.id, newPerson);
    return { success: true, user: newPerson };
  };

  const updatePersonnel = (id: string, updatedData: Partial<User>) => {
    const existing = users.find((user) => user.id === id);
    if (!existing) return false;
    if (
      id === LOCAL_ADMIN_ID &&
      updatedData.role &&
      updatedData.role !== 'مدیر ارشد نت و نگهداری'
    ) return false;
    const updated = { ...existing, ...updatedData };
    setUsers((prev) =>
      prev.map((user) => (user.id === id ? updated : user))
    );
    setLocalCredentials((previous) =>
      previous.map((credential) =>
        credential.userId === id
          ? { ...credential, personnelCode: updated.personnelCode || updated.id }
          : credential
      )
    );
    if (isConfiguredAdmin()) enqueuePersonnelAction('upsert', id, updated);
    return true;
  };

  const deletePersonnel = (id: string) => {
    if (id === LOCAL_ADMIN_ID) {
      return { success: false, error: 'حساب مدیر محلی برای حفظ دسترسی این دستگاه قابل حذف نیست.' };
    }
    if (users.length <= 1) {
      return { success: false, error: 'حداقل یک کاربر فعال باید در سامانه باقی بماند.' };
    }
    const remaining = users.filter((u) => u.id !== id);
    if (remaining.length === users.length) {
      return { success: false, error: 'پرسنل مورد نظر یافت نشد.' };
    }
    setUsers(remaining);
    setLocalCredentials((previous) => previous.filter((credential) => credential.userId !== id));
    if (isConfiguredAdmin()) enqueuePersonnelAction('delete', id);
    return { success: true };
  };

  const logout = async () => {
    setLocalSessionUser(null);
    await signOut(auth);
  };

  const localLoginAccounts: LocalLoginAccount[] = localCredentials.flatMap((credential) => {
    const user = users.find((item) => item.id === credential.userId);
    return user
      ? [{
          id: user.id,
          fullName: user.fullName,
          personnelCode: credential.personnelCode,
          role: user.role,
        }]
      : [];
  });

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        cloudUser,
        isAuthenticated: !!cloudUser,
        isLocallyAuthenticated: !!localSessionUser,
        authReady,
        localAccessConfigured: localCredentials.length > 0,
        localLoginAccounts,
        users,
        personnelSyncError,
        loginWithEmail,
        loginWithLocalPin,
        setupLocalAdministrator,
        setLocalPin,
        registerWithEmail,
        loginWithSocial,
        updateProfile,
        addPersonnel,
        updatePersonnel,
        deletePersonnel,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
