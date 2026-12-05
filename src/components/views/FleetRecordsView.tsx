import React, { useMemo, useState } from 'react';
import { getBytes, ref as storageRef } from 'firebase/storage';
import {
  AlertTriangle,
  Archive,
  CalendarClock,
  Download,
  FileImage,
  FilePlus2,
  FileText,
  Printer,
  ShieldCheck,
  Trash2,
  Truck,
  UserRound,
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePrint } from '../../context/PrintContext';
import {
  deleteAttachmentFromIndexedDB,
  loadAttachmentFromIndexedDB,
  saveAttachmentToIndexedDB,
} from '../../utils/offlineStorage';
import { storage } from '../../firebase';
import { DriverHandoverRecord, FleetDocumentRecord } from '../../types';

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const CHECKLIST = [
  'وضعیت بدنه، کابین و شیشه‌ها',
  'موتور، نشتی‌ها و سیستم هیدرولیک',
  'ترمز، لاستیک یا زنجیر و چراغ‌ها',
  'کپسول آتش‌نشانی و تجهیزات ایمنی',
  'جعبه ابزار و متعلقات تحویلی',
];

function getExpiryState(expiresAt: string): { label: string; tone: string } | null {
  if (!expiresAt) return null;
  const days = Math.ceil((new Date(`${expiresAt}T23:59:59`).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { label: `منقضی‌شده (${Math.abs(days)} روز)`, tone: 'text-red-300 bg-red-500/10 border-red-500/20' };
  if (days <= 30) return { label: `سررسید تا ${days} روز دیگر`, tone: 'text-amber-300 bg-amber-500/10 border-amber-500/20' };
  return { label: `معتبر تا ${new Date(`${expiresAt}T12:00:00`).toLocaleDateString('fa-IR')}`, tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20' };
}

export const FleetRecordsView: React.FC = () => {
  const {
    assets,
    updateAsset,
    fleetDocuments: documents,
    handovers,
    addFleetDocument,
    deleteFleetDocument,
    addHandover,
    cloudSyncReady,
  } = useOfflineSync();
  const { openPrintPreview } = usePrint();
  const [activeSection, setActiveSection] = useState<'documents' | 'handovers'>('documents');
  const [assetId, setAssetId] = useState(assets[0]?.id || '');
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentCategory, setDocumentCategory] = useState<FleetDocumentRecord['category']>('insurance');
  const [issuer, setIssuer] = useState('');
  const [reference, setReference] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [toDriver, setToDriver] = useState('');
  const [meter, setMeter] = useState(assets[0]?.runningHours || 0);
  const [fuelPercent, setFuelPercent] = useState(50);
  const [condition, setCondition] = useState('');
  const [accessories, setAccessories] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const selectedAsset = assets.find((asset) => asset.id === assetId) || assets[0];
  const expiringCount = useMemo(
    () => documents.filter((document) => {
      if (document.category !== 'insurance' || !document.expiresAt) return false;
      const expiry = new Date(`${document.expiresAt}T23:59:59`).getTime();
      return expiry - Date.now() <= 30 * 86_400_000;
    }).length,
    [documents]
  );

  const handleSaveDocument = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!selectedAsset || !documentTitle.trim()) {
      setError('دستگاه و عنوان سند را مشخص کنید.');
      return;
    }
    if (file && file.size > MAX_FILE_SIZE) {
      setError('حجم فایل باید حداکثر ۲۰ مگابایت باشد.');
      return;
    }

    const id = `fleet-doc-${crypto.randomUUID()}`;
    const record: FleetDocumentRecord = {
      id,
      assetId: selectedAsset.id,
      title: documentTitle.trim(),
      category: documentCategory,
      issuer: issuer.trim(),
      reference: reference.trim(),
      expiresAt,
      notes: notes.trim(),
      fileName: file?.name || '',
      mimeType: file?.type || '',
      size: file?.size || 0,
      createdAt: new Date().toISOString(),
    };

    try {
      if (file) await saveAttachmentToIndexedDB(id, file);
      try {
        addFleetDocument(record);
      } catch (storageError) {
        if (file) await deleteAttachmentFromIndexedDB(id);
        throw storageError;
      }
      setDocumentTitle('');
      setIssuer('');
      setReference('');
      setExpiresAt('');
      setNotes('');
      setFile(null);
      setMessage(cloudSyncReady
        ? 'سند ذخیره شد؛ اطلاعات و فایل در صف همگام‌سازی ابری قرار گرفت.'
        : 'سند به‌صورت محلی ذخیره شد و پس از ورود و اتصال به Firebase همگام‌سازی می‌شود.');
    } catch (storageError) {
      console.error('Unable to save fleet document:', storageError);
      setError('ذخیره سند یا پیوست ناموفق بود. فضای دستگاه را بررسی و دوباره تلاش کنید.');
    }
  };

  const handleDownload = async (record: FleetDocumentRecord) => {
    setError('');
    try {
      let blob = await loadAttachmentFromIndexedDB(record.id);
      if (!blob && record.attachmentPath) {
        const bytes = await getBytes(storageRef(storage, record.attachmentPath), MAX_FILE_SIZE);
        blob = new Blob([bytes], { type: record.mimeType || 'application/octet-stream' });
        await saveAttachmentToIndexedDB(record.id, blob);
      }
      if (!blob) throw new Error('The attachment is not available in local or cloud storage.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = record.fileName || record.title;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      console.error('Unable to retrieve fleet attachment:', downloadError);
      setError('خواندن فایل پیوست ناموفق بود.');
    }
  };

  const handleDeleteDocument = async (record: FleetDocumentRecord) => {
    if (!window.confirm(`سند «${record.title}» حذف شود؟`)) return;
    setError('');
    try {
      if (record.fileName) await deleteAttachmentFromIndexedDB(record.id);
      deleteFleetDocument(record.id);
    } catch (deleteError) {
      console.error('Unable to delete fleet document:', deleteError);
      setError('حذف سند یا فایل آن ناموفق بود.');
    }
  };

  const handleSaveHandover = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!selectedAsset || !toDriver.trim()) {
      setError('دستگاه و نام راننده تحویل‌گیرنده الزامی است.');
      return;
    }
    if (!Number.isFinite(meter) || meter < selectedAsset.runningHours) {
      setError(`کارکرد تحویل نمی‌تواند از آخرین کارکرد ثبت‌شده (${selectedAsset.runningHours.toLocaleString()}) کمتر باشد.`);
      return;
    }

    const record: DriverHandoverRecord = {
      id: `handover-${crypto.randomUUID()}`,
      assetId: selectedAsset.id,
      assetCode: selectedAsset.code,
      assetName: selectedAsset.name,
      plateNumber: selectedAsset.plateNumber || '',
      fromDriver: selectedAsset.driverName || 'ثبت نشده',
      toDriver: toDriver.trim(),
      workshop: selectedAsset.workshopLocation,
      meter,
      fuelPercent,
      condition: condition.trim(),
      accessories: accessories.trim(),
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      addHandover(record);
      updateAsset(selectedAsset.id, { driverName: record.toDriver, runningHours: meter });
      setToDriver('');
      setCondition('');
      setAccessories('');
      setNotes('');
      setMessage('صورتجلسه ثبت شد و راننده/کارکرد شناسنامه دستگاه به‌روز شد.');
    } catch (storageError) {
      console.error('Unable to save driver handover:', storageError);
      setError('ثبت صورتجلسه ناموفق بود.');
    }
  };

  const printHandover = (record: DriverHandoverRecord) => {
    openPrintPreview({
      title: 'صورتجلسه تحویل و تحول ماشین‌آلات به راننده',
      subtitle: `${record.assetName} · کد ${record.assetCode}`,
      documentCode: `OMK-HO-${record.assetCode}`,
      renderContent: (settings) => (
        <div className="space-y-4 text-slate-900 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border border-slate-300 rounded-lg bg-slate-50 p-3">
            <div>دستگاه: <strong>{record.assetName}</strong></div>
            <div>کدینگ: <strong className="font-mono">{record.assetCode}</strong></div>
            <div>شماره پلاک: <strong className="font-mono">{record.plateNumber || '-'}</strong></div>
            <div>تحویل‌دهنده: <strong>{record.fromDriver}</strong></div>
            <div>تحویل‌گیرنده: <strong>{record.toDriver}</strong></div>
            <div>زمان ثبت: <strong>{new Date(record.createdAt).toLocaleString('fa-IR')}</strong></div>
            <div>کارکرد کنتور: <strong>{record.meter.toLocaleString('fa-IR')}</strong></div>
            <div>سطح سوخت: <strong>{record.fuelPercent}٪</strong></div>
            <div>محل استقرار: <strong>{record.workshop}</strong></div>
          </div>
          <table className="w-full border border-slate-300 text-right">
            <thead className="bg-slate-200"><tr><th className="p-2 border border-slate-300">ردیف</th><th className="p-2 border border-slate-300">مورد بازرسی</th><th className="p-2 border border-slate-300">وضعیت / توضیحات</th></tr></thead>
            <tbody>{CHECKLIST.map((item, index) => <tr key={item}><td className="p-2 border border-slate-300 text-center">{index + 1}</td><td className="p-2 border border-slate-300">{item}</td><td className="p-2 border border-slate-300">{record.condition || '........................................'}</td></tr>)}</tbody>
          </table>
          <div className="border border-slate-300 rounded p-3 min-h-12">متعلقات: {record.accessories || '........................................'}<br />ملاحظات: {record.notes || '........................................'}</div>
          {settings.showSignatures && <div className="grid grid-cols-2 gap-10 pt-5 text-center"><div>امضای تحویل‌دهنده<div className="h-12 border-b border-dashed border-slate-500" /></div><div>امضای تحویل‌گیرنده<div className="h-12 border-b border-dashed border-slate-500" /></div></div>}
        </div>
      ),
    });
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-amber-400 font-semibold">مدیریت ناوگان</p>
          <h1 className="text-xl font-black text-white mt-1">اسناد، بیمه و تحویل‌وتحول</h1>
          <p className="text-xs text-slate-400 mt-1">اطلاعات و فایل‌ها آفلاین در دستگاه نگهداری و پس از ورود به حساب به فضای ابری منتقل می‌شوند.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className={`rounded-xl border p-3 ${expiringCount ? 'border-amber-500/30 bg-amber-500/10 text-amber-200' : 'border-white/10 bg-white/[0.03] text-slate-300'}`}>
            <ShieldCheck className="inline h-4 w-4 ml-1" /> {expiringCount} بیمه سررسیددار
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-slate-300">
            <Archive className="inline h-4 w-4 ml-1" /> {handovers.length} صورتجلسه
          </div>
        </div>
      </header>

      <div className="flex gap-2 border-b border-white/10">
        <button type="button" onClick={() => { setMessage(''); setError(''); setActiveSection('documents'); }} className={`px-4 py-2.5 text-sm font-bold border-b-2 ${activeSection === 'documents' ? 'text-amber-300 border-amber-400' : 'text-slate-400 border-transparent'}`}>
          <FileText className="inline h-4 w-4 ml-2" /> اسناد و بیمه‌نامه‌ها
        </button>
        <button type="button" onClick={() => { setMessage(''); setError(''); setActiveSection('handovers'); }} className={`px-4 py-2.5 text-sm font-bold border-b-2 ${activeSection === 'handovers' ? 'text-amber-300 border-amber-400' : 'text-slate-400 border-transparent'}`}>
          <Truck className="inline h-4 w-4 ml-2" /> تحویل‌وتحول راننده
        </button>
      </div>

      {message && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-200">{message}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-200">{error}</p>}

      {activeSection === 'documents' ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)] gap-4">
          <form onSubmit={handleSaveDocument} className="surface-elevated rounded-2xl p-4 sm:p-5 space-y-3 self-start">
            <h2 className="font-bold text-white"><FilePlus2 className="inline h-4 w-4 ml-2 text-amber-400" />ثبت سند یا بیمه‌نامه</h2>
            <label className="block text-xs text-slate-300">ماشین‌آلات
              <select value={assetId} onChange={(event) => setAssetId(event.target.value)} className="form-input-persian mt-1" required>
                {assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.code} · {asset.name}</option>)}
              </select>
            </label>
            {selectedAsset && (
              <p className="text-xs text-slate-400">
                راننده مرتبط: <strong className="text-slate-200">{selectedAsset.driverName || 'ثبت نشده'}</strong>
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs text-slate-300">نوع
                <select value={documentCategory} onChange={(event) => setDocumentCategory(event.target.value as FleetDocumentRecord['category'])} className="form-input-persian mt-1">
                  <option value="insurance">بیمه‌نامه</option><option value="document">سند / مدرک</option>
                </select>
              </label>
              <label className="block text-xs text-slate-300">عنوان
                <input value={documentTitle} onChange={(event) => setDocumentTitle(event.target.value)} className="form-input-persian mt-1" placeholder="بیمه شخص ثالث" required />
              </label>
              <label className="block text-xs text-slate-300">شرکت بیمه / صادرکننده
                <input value={issuer} onChange={(event) => setIssuer(event.target.value)} className="form-input-persian mt-1" />
              </label>
              <label className="block text-xs text-slate-300">شماره بیمه‌نامه / سند
                <input value={reference} onChange={(event) => setReference(event.target.value)} className="form-input-persian mt-1" />
              </label>
              <label className="block text-xs text-slate-300">تاریخ انقضا
                <input type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} className="form-input-persian mt-1" />
              </label>
              <label className="block text-xs text-slate-300">بارگذاری تصویر یا فایل
                <input type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-1 block w-full text-xs text-slate-300 file:ml-2 file:rounded-lg file:border-0 file:bg-amber-500/15 file:px-3 file:py-2 file:text-amber-200" />
              </label>
            </div>
            {file && <p className="text-[11px] text-slate-400">{file.name} · {(file.size / (1024 * 1024)).toFixed(2)} MB</p>}
            <label className="block text-xs text-slate-300">توضیحات
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className="form-input-persian mt-1" />
            </label>
            <p className="text-[11px] text-amber-200/80 flex gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /> فایل‌ها تا ۲۰ مگابایت ابتدا محلی ذخیره و با اتصال حساب به Firebase Storage فرستاده می‌شوند.</p>
            <button type="submit" className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400">ثبت سند</button>
          </form>

          <section className="space-y-3">
            <h2 className="font-bold text-white">اسناد ثبت‌شده <span className="text-xs text-slate-400">({documents.length})</span></h2>
            {documents.length === 0 ? <div className="surface-elevated rounded-2xl p-8 text-center text-sm text-slate-400">هنوز سندی ثبت نشده است.</div> : documents.map((record) => {
              const asset = assets.find((item) => item.id === record.assetId);
              const expiry = record.category === 'insurance' ? getExpiryState(record.expiresAt) : null;
              return (
                <article key={record.id} className="surface-elevated rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="rounded-xl bg-white/[0.05] p-3 text-amber-300"><FileImage className="h-5 w-5" /></div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white truncate">{record.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{asset?.code || 'دستگاه حذف شده'} · {asset?.name || ''} · راننده: {asset?.driverName || 'ثبت نشده'} {record.issuer && `· ${record.issuer}`}</p>
                    {record.reference && <p className="text-xs text-slate-500 mt-1">شماره: {record.reference}</p>}
                    {expiry && <p className={`inline-flex mt-2 rounded-full border px-2 py-1 text-[11px] ${expiry.tone}`}><CalendarClock className="h-3.5 w-3.5 ml-1" />{expiry.label}</p>}
                    {record.fileName && <p className="text-[11px] text-slate-500 mt-1 truncate">{record.fileName}</p>}
                  </div>
                  {record.fileName && <button type="button" onClick={() => void handleDownload(record)} className="rounded-lg p-2 text-cyan-300 hover:bg-cyan-500/10" aria-label="دریافت فایل"><Download className="h-4 w-4" /></button>}
                  <button type="button" onClick={() => void handleDeleteDocument(record)} className="rounded-lg p-2 text-red-300 hover:bg-red-500/10" aria-label="حذف سند"><Trash2 className="h-4 w-4" /></button>
                </article>
              );
            })}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)] gap-4">
          <form onSubmit={handleSaveHandover} className="surface-elevated rounded-2xl p-4 sm:p-5 space-y-3 self-start">
            <h2 className="font-bold text-white"><UserRound className="inline h-4 w-4 ml-2 text-amber-400" />ثبت تحویل دستگاه</h2>
            <label className="block text-xs text-slate-300">ماشین‌آلات
              <select value={assetId} onChange={(event) => {
                const asset = assets.find((item) => item.id === event.target.value);
                setAssetId(event.target.value);
                if (asset) setMeter(asset.runningHours);
              }} className="form-input-persian mt-1" required>
                {assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.code} · {asset.name}</option>)}
              </select>
            </label>
            {selectedAsset && <p className="text-xs text-slate-400">راننده فعلی: <strong className="text-slate-200">{selectedAsset.driverName || 'ثبت نشده'}</strong> · پلاک: <strong className="font-mono">{selectedAsset.plateNumber || 'ثبت نشده'}</strong></p>}
            <label className="block text-xs text-slate-300">نام راننده تحویل‌گیرنده
              <input value={toDriver} onChange={(event) => setToDriver(event.target.value)} className="form-input-persian mt-1" required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-slate-300">کارکرد هنگام تحویل
                <input type="number" min={selectedAsset?.runningHours || 0} value={meter} onChange={(event) => setMeter(Number(event.target.value))} className="form-input-persian mt-1" required />
              </label>
              <label className="block text-xs text-slate-300">سطح سوخت (%)
                <input type="number" min={0} max={100} value={fuelPercent} onChange={(event) => setFuelPercent(Number(event.target.value))} className="form-input-persian mt-1" required />
              </label>
            </div>
            <label className="block text-xs text-slate-300">وضعیت ظاهری/فنی
              <textarea value={condition} onChange={(event) => setCondition(event.target.value)} rows={2} className="form-input-persian mt-1" placeholder="شرح سلامت، عیب یا خسارت مشاهده‌شده" />
            </label>
            <label className="block text-xs text-slate-300">متعلقات تحویلی
              <input value={accessories} onChange={(event) => setAccessories(event.target.value)} className="form-input-persian mt-1" placeholder="کارت سوخت، جعبه ابزار، کپسول..." />
            </label>
            <label className="block text-xs text-slate-300">توضیحات
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className="form-input-persian mt-1" />
            </label>
            <button type="submit" className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400">ثبت و به‌روزرسانی راننده دستگاه</button>
          </form>

          <section className="space-y-3">
            <h2 className="font-bold text-white">سوابق تحویل‌وتحول <span className="text-xs text-slate-400">({handovers.length})</span></h2>
            {handovers.length === 0 ? <div className="surface-elevated rounded-2xl p-8 text-center text-sm text-slate-400">هنوز صورتجلسه‌ای ثبت نشده است.</div> : handovers.map((record) => (
              <article key={record.id} className="surface-elevated rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="rounded-xl bg-white/[0.05] p-3 text-amber-300"><Truck className="h-5 w-5" /></div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-white">{record.assetCode} · {record.assetName}</h3>
                  <p className="text-xs text-slate-400 mt-1">{record.fromDriver} ← {record.toDriver} · کارکرد {record.meter.toLocaleString('fa-IR')}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{new Date(record.createdAt).toLocaleString('fa-IR')}</p>
                </div>
                <button type="button" onClick={() => printHandover(record)} className="rounded-lg p-2 text-cyan-300 hover:bg-cyan-500/10" aria-label="چاپ صورتجلسه"><Printer className="h-4 w-4" /></button>
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  );
};
