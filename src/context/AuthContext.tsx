import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { initialUsers } from '../data/initialData';
import { auth, db } from '../firebase';
import {
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import avatarFleetDirector from '../assets/images/avatar_fleet_director_1795008761098.jpg';
import avatarEngineerLead from '../assets/images/avatar_engineer_lead_1795008758294.jpg';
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

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  users: User[];
  loginWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  registerWithEmail: (data: {
    fullName: string;
    email: string;
    password?: string;
    phone: string;
    role: UserRole;
    company?: string;
    department?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  loginWithSocial: (provider: 'google' | 'facebook') => Promise<void>;
  updateProfile: (updatedData: Partial<User>) => Promise<boolean>;
  addPersonnel: (data: AddPersonnelInput) => { success: boolean; error?: string; user?: User };
  updatePersonnel: (id: string, updatedData: Partial<User>) => boolean;
  deletePersonnel: (id: string) => { success: boolean; error?: string };
  logout: () => void;
  switchUser: (userId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const sanitizeAvatarUrl = (url?: string, fallback: string = avatarFleetDirector): string => {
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
    workshopLocation: user.workshopLocation || defaultUser?.workshopLocation || 'کارگاه عملیاتی چابهار',
    shift: user.shift || defaultUser?.shift || 'morning',
    employmentStatus: user.employmentStatus || defaultUser?.employmentStatus || 'active',
    leaveBalanceDays:
      typeof user.leaveBalanceDays === 'number'
        ? user.leaveBalanceDays
        : defaultUser?.leaveBalanceDays ?? 24
  };
};

const PERSONNEL_SEED_KEY = 'omk_personnel_seed_v2';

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

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('aranet_cmms_current_user');
      if (saved) {
        return sanitizeUser(JSON.parse(saved) as User, 0);
      }
      return initialUsers[0] || null;
    } catch {
      return initialUsers[0] || null;
    }
  });

  useEffect(() => {
    localStorage.setItem('aranet_cmms_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('aranet_cmms_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('aranet_cmms_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    const handleImported = (e: Event) => {
      const detail = (e as CustomEvent<User[]>).detail;
      if (Array.isArray(detail) && detail.length > 0) {
        const sanitized = detail.map((u, i) => sanitizeUser(u, i));
        setUsers(sanitized);
      }
    };
    window.addEventListener('omk:users-imported', handleImported);
    return () => window.removeEventListener('omk:users-imported', handleImported);
  }, []);

  const loginWithEmail = async (email: string, _pass: string) => {
    const trimmed = email.trim().toLowerCase();
    const found = users.find((u) => u.email.toLowerCase() === trimmed);
    if (!found) {
      return { success: false, error: 'کاربری با این ایمیل یافت نشد. لطفاً ابتدا ثبت نام کنید.' };
    }
    setCurrentUser(found);
    return { success: true };
  };

  const registerWithEmail = async (data: {
    fullName: string;
    email: string;
    password?: string;
    phone: string;
    role: UserRole;
    company?: string;
    department?: string;
  }) => {
    const trimmed = data.email.trim().toLowerCase();
    const exists = users.find((u) => u.email.toLowerCase() === trimmed);
    if (exists) {
      return { success: false, error: 'این ایمیل قبلاً در سامانه ثبت شده است.' };
    }

    const nextNumber = users.length + 101;
    const newUser: User = {
      id: 'u-' + Date.now(),
      personnelCode: `OMK-${nextNumber}`,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      role: data.role,
      company: data.company || 'صنایع ماشین‌آلات صنعتی OMK',
      department: data.department || 'واحد نگهداری و تعمیرات (CMMS)',
      workshopLocation: 'کارگاه عملیاتی چابهار',
      shift: 'morning',
      employmentStatus: 'active',
      leaveBalanceDays: 26,
      avatarUrl: avatarTechMech,
      provider: 'email',
      createdAt: new Date().toLocaleDateString('fa-IR')
    };

    const nextUsers = [...users, newUser];
    setUsers(nextUsers);
    setCurrentUser(newUser);
    return { success: true };
  };

  const loginWithSocial = async (provider: 'google' | 'facebook') => {
    try {
      if (provider === 'google') {
        const authProvider = new GoogleAuthProvider();
        const cred = await signInWithPopup(auth, authProvider);
        if (cred.user) {
          const userObj: User = {
            id: cred.user.uid,
            personnelCode: 'OMK-101',
            fullName: cred.user.displayName || 'مهندس مهدی کمالی',
            email: cred.user.email || 'omk.machinary@gmail.com',
            phone: '09123456789',
            role: 'مدیر ارشد نت و نگهداری',
            company: 'صنایع ماشین‌آلات صنعتی OMK',
            department: 'اداره نگهداری و تعمیرات (CMMS)',
            workshopLocation: 'کارگاه عملیاتی چابهار',
            shift: 'morning',
            employmentStatus: 'active',
            leaveBalanceDays: 24,
            avatarUrl: sanitizeAvatarUrl(cred.user.photoURL || undefined, avatarFleetDirector),
            provider: 'google',
            createdAt: new Date().toLocaleDateString('fa-IR')
          };
          setCurrentUser(userObj);
          setUsers((prev) => {
            const idx = prev.findIndex((u) => u.email === userObj.email);
            if (idx >= 0) {
              const cp = [...prev];
              cp[idx] = userObj;
              return cp;
            }
            return [...prev, userObj];
          });
          try {
            await setDoc(doc(db, 'users', userObj.id), userObj, { merge: true });
          } catch (e) {
            console.warn('Firestore user save notice:', e);
          }
          return;
        }
      }
    } catch (popupErr) {
      console.warn('Popup login fallback:', popupErr);
    }

    const socialUser: User = {
      id: 'u-social-' + Date.now(),
      personnelCode: `OMK-${users.length + 101}`,
      fullName: provider === 'google' ? 'مهندس مهدی کمالی (Google)' : 'کاربر صنعتی (OMK)',
      email: provider === 'google' ? 'omk.machinary@gmail.com' : 'user.ops@omk-cmms.ir',
      phone: '09120000000',
      role: 'مدیر ارشد نت و نگهداری',
      company: 'صنایع ماشین‌آلات صنعتی OMK',
      department: 'مدیریت ناوگان و تجهیزات صنعتی',
      workshopLocation: 'کارگاه عملیاتی چابهار',
      shift: 'morning',
      employmentStatus: 'active',
      leaveBalanceDays: 24,
      avatarUrl: provider === 'google' ? avatarFleetDirector : avatarEngineerLead,
      provider: provider,
      createdAt: new Date().toLocaleDateString('fa-IR')
    };

    const existingIndex = users.findIndex((u) => u.email === socialUser.email);
    if (existingIndex >= 0) {
      setCurrentUser(users[existingIndex]);
    } else {
      setUsers((prev) => [...prev, socialUser]);
      setCurrentUser(socialUser);
    }
  };

  const updateProfile = async (updatedData: Partial<User>) => {
    if (!currentUser) return false;
    const updated: User = { ...currentUser, ...updatedData };
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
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
      workshopLocation: data.workshopLocation?.trim() || 'کارگاه عملیاتی چابهار',
      shift: data.shift || 'morning',
      employmentStatus: data.employmentStatus || 'active',
      leaveBalanceDays: typeof data.leaveBalanceDays === 'number' ? data.leaveBalanceDays : 26,
      avatarUrl: sanitizeAvatarUrl(data.avatarUrl, avatarTechMech),
      provider: 'email',
      createdAt: new Date().toLocaleDateString('fa-IR')
    };

    setUsers((prev) => [...prev, newPerson]);
    return { success: true, user: newPerson };
  };

  const updatePersonnel = (id: string, updatedData: Partial<User>) => {
    let found = false;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u;
        found = true;
        return { ...u, ...updatedData };
      })
    );
    if (currentUser?.id === id) {
      setCurrentUser((prev) => (prev ? { ...prev, ...updatedData } : prev));
    }
    return found;
  };

  const deletePersonnel = (id: string) => {
    if (users.length <= 1) {
      return { success: false, error: 'حداقل یک کاربر فعال باید در سامانه باقی بماند.' };
    }
    const remaining = users.filter((u) => u.id !== id);
    if (remaining.length === users.length) {
      return { success: false, error: 'پرسنل مورد نظر یافت نشد.' };
    }
    setUsers(remaining);
    if (currentUser?.id === id) {
      setCurrentUser(remaining[0] || null);
    }
    return { success: true };
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (target) {
      setCurrentUser(target);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        users,
        loginWithEmail,
        registerWithEmail,
        loginWithSocial,
        updateProfile,
        addPersonnel,
        updatePersonnel,
        deletePersonnel,
        logout,
        switchUser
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
