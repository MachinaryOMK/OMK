import React, { useState } from 'react';
import { X, Mail, Lock, User, Phone, Briefcase, Building, LogIn, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { loginWithEmail, registerWithEmail, loginWithSocial } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('صنایع ماشین‌آلات صنعتی OMK');
  const [department, setDepartment] = useState('واحد نگهداری و تعمیرات');

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!loginEmail || !loginPassword) {
      setErrorMessage('لطفاً ایمیل و رمز عبور را وارد کنید.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await loginWithEmail(loginEmail, loginPassword);
      if (res.success) {
        setSuccessMessage('ورود با موفقیت انجام شد!');
        setTimeout(() => onClose(), 700);
      } else {
        setErrorMessage(res.error || 'خطا در ورود به سامانه.');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'خطا در ورود به سامانه.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!fullName.trim() || !regEmail.trim() || !phone.trim() || regPassword.length < 6) {
      setErrorMessage('لطفاً نام، ایمیل، شماره تماس و رمز عبور حداقل ۶ نویسه‌ای را کامل کنید.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerWithEmail({
        fullName,
        email: regEmail,
        password: regPassword,
        phone,
        company,
        department
      });

      if (res.success) {
        setSuccessMessage(
          res.warning
            ? `حساب ساخته شد. ${res.warning}`
            : 'حساب کاربری جدید با موفقیت ساخته شد.'
        );
        if (!res.warning) setTimeout(() => onClose(), 700);
      } else {
        setErrorMessage(res.error || 'خطا در ایجاد حساب کاربری.');
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'خطا در ایجاد حساب کاربری.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocial = async (provider: 'google' | 'facebook') => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await loginWithSocial(provider);
      setSuccessMessage(`ورود از طریق ${provider === 'google' ? 'گوگل' : 'فیس‌بوک'} با موفقیت انجام شد.`);
      setTimeout(() => onClose(), 700);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'ورود انجام نشد.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-extrabold text-white text-xs">
              OMK
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">احراز هویت کاربران OMK.CMMS</h2>
              <p className="text-[11px] text-slate-400">سامانه متمرکز ورود تکنسین‌ها و مدیران نت</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-slate-800 bg-slate-900/40">
          <button
            onClick={() => { setActiveTab('login'); setErrorMessage(null); }}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
              activeTab === 'login'
                ? 'border-cyan-500 text-cyan-400 bg-cyan-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>ورود به سیستم</span>
          </button>
          <button
            onClick={() => { setActiveTab('register'); setErrorMessage(null); }}
            className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
              activeTab === 'register'
                ? 'border-cyan-500 text-cyan-400 bg-cyan-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>ثبت‌نام پرسنل جدید</span>
          </button>
        </div>

        {/* Alerts */}
        <div className="p-4 pb-0">
          {errorMessage && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-950/50 border border-red-500/40 text-red-300 text-xs mb-3">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-xs mb-3">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-4 space-y-4">
          {/* Social Logins */}
          <div className="space-y-2">
            {!Capacitor.isNativePlatform() ? (
              <>
                <p className="text-[11px] text-slate-400 text-center font-medium">ورود سریع:</p>
              <button
                type="button"
                onClick={() => handleSocial('google')}
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs font-medium transition cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>ورود با Google</span>
              </button>
              </>
            ) : (
              <p className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-center text-[11px] leading-6 text-slate-400">
                برای همگام‌سازی ایمن، در اپ اندروید با ایمیل و رمز عبور حساب خود وارد شوید.
              </p>
            )}
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-800"></div>
            <span className="flex-shrink mx-2 text-[10px] text-slate-400">یا با اطلاعات کاربری</span>
            <div className="flex-grow border-t border-slate-800"></div>
          </div>

          {activeTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  ایمیل کاربری یا سازمانی
                </label>
                <div className="relative">
                  <Mail className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="omk.machinary@gmail.com"
                    autoComplete="email"
                    required
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  رمز عبور
                </label>
                <div className="relative">
                  <Lock className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 transition"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition shadow-lg shadow-cyan-950 cursor-pointer disabled:cursor-wait disabled:opacity-50"
                >
                  {isSubmitting ? 'در حال بررسی…' : 'ورود به سامانه نت'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-2.5 pr-1">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">نام و نام خانوادگی</label>
                <div className="relative">
                  <User className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مهندس احمد رحیمی"
                    autoComplete="name"
                    required
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">ایمیل</label>
                <div className="relative">
                  <Mail className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="mahmoudi@omk-cmms.ir"
                    autoComplete="email"
                    required
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">شماره تماس مستقیم</label>
                <div className="relative">
                  <Phone className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09121234567"
                    autoComplete="tel"
                    required
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <div className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
                  <p className="text-[11px] text-slate-400">سمت اولیه</p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-slate-200">
                    <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
                    تکنسین فنی نت
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">کارخانه / شرکت</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">واحد / دپارتمان</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">کلمه عبور</label>
                <div className="relative">
                  <Lock className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="حداقل ۶ کاراکتر"
                    autoComplete="new-password"
                    minLength={6}
                    required
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition shadow-lg shadow-cyan-950 cursor-pointer disabled:cursor-wait disabled:opacity-50"
                >
                  {isSubmitting ? 'در حال ایجاد حساب…' : 'تکمیل و ایجاد حساب کاربری'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
