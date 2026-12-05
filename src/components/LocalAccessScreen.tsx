import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LocalAccessScreenProps {
  hasLocalAccess: boolean;
}

export const LocalAccessScreen: React.FC<LocalAccessScreenProps> = ({ hasLocalAccess }) => {
  const {
    localLoginAccounts,
    loginWithLocalPin,
    setupLocalAdministrator,
  } = useAuth();
  const [personnelCode, setPersonnelCode] = useState(localLoginAccounts[0]?.personnelCode || '');
  const [pin, setPin] = useState('');
  const [pinConfirmation, setPinConfirmation] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!localLoginAccounts.some((account) => account.personnelCode === personnelCode)) {
      setPersonnelCode(localLoginAccounts[0]?.personnelCode || '');
    }
  }, [localLoginAccounts, personnelCode]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    if (!hasLocalAccess && pin !== pinConfirmation) {
      setErrorMessage('PIN و تکرار آن یکسان نیستند.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = hasLocalAccess
        ? await loginWithLocalPin(personnelCode, pin)
        : await setupLocalAdministrator(pin);
      if (!result.success) setErrorMessage(result.error || 'ورود محلی انجام نشد.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0b0f17] px-4 py-8 text-slate-100">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
            {hasLocalAccess ? <KeyRound className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="text-lg font-bold">ورود محلی OMK.CMMS</h1>
            <p className="mt-1 text-xs text-slate-400">
              {hasLocalAccess ? 'بدون نیاز به اینترنت وارد شوید.' : 'راه‌اندازی اولیهٔ مدیر این دستگاه'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!hasLocalAccess ? (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-6 text-slate-300">
              حساب مدیر محلی برای <strong className="text-amber-200">Behnam Zakeri</strong> ساخته می‌شود.
              PIN را خودتان انتخاب کنید؛ روی این دستگاه به‌صورت هش‌شده ذخیره خواهد شد.
            </div>
          ) : localLoginAccounts.length > 0 ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">کاربر محلی</label>
              <select
                value={personnelCode}
                onChange={(event) => setPersonnelCode(event.target.value)}
                className="form-input-persian w-full"
                required
              >
                {localLoginAccounts.map((account) => (
                  <option key={account.id} value={account.personnelCode}>
                    {account.fullName} · {account.personnelCode}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs leading-6 text-red-200">
              اطلاعات حساب محلی ناقص است. برای بازیابی، پشتیبان داده را نگه دارید و با پشتیبانی تماس بگیرید.
            </p>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              {hasLocalAccess ? 'PIN محلی' : 'ساخت PIN مدیر (۵ تا ۱۲ رقم)'}
            </label>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              minLength={5}
              maxLength={12}
              autoComplete="current-password"
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 12))}
              className="form-input-persian w-full text-center font-mono tracking-[0.3em]"
              placeholder="•••••"
              required
            />
          </div>

          {!hasLocalAccess && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">تکرار PIN</label>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                minLength={5}
                maxLength={12}
                autoComplete="new-password"
                value={pinConfirmation}
                onChange={(event) => setPinConfirmation(event.target.value.replace(/\D/g, '').slice(0, 12))}
                className="form-input-persian w-full text-center font-mono tracking-[0.3em]"
                placeholder="•••••"
                required
              />
            </div>
          )}

          {errorMessage && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || (hasLocalAccess && localLoginAccounts.length === 0)}
            className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-wait disabled:opacity-50"
          >
            {isSubmitting
              ? 'در حال بررسی…'
              : hasLocalAccess
                ? 'ورود به برنامه'
                : 'ساخت مدیر محلی و ادامه'}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] leading-5 text-slate-500">
          ورود به همگام‌سازی ابری جداگانه است و پس از ورود محلی از بخش پروفایل انجام می‌شود.
        </p>
      </section>
    </main>
  );
};
