import React, { useState } from 'react';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  DollarSign,
  Pencil,
  Trash2,
  X
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { SparePart } from '../../types';

export const SparePartsView: React.FC = () => {
  const {
    spareParts,
    updateSparePartStock,
    addSparePart,
    updateSparePart,
    deleteSparePart
  } = useOfflineSync();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<SparePart | null>(null);
  const [deleteTargetPart, setDeleteTargetPart] = useState<SparePart | null>(null);
  const [adjustStockPart, setAdjustStockPart] = useState<SparePart | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number>(1);
  const [adjustType, setAdjustType] = useState<'in' | 'out'>('in');
  const [adjustReason, setAdjustReason] = useState('خرید جدید فاکتور رسمی');

  // Form state
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState('بلبرینگ و یاتاقان');
  const [newRack, setNewRack] = useState('قفسه A-01 طبقه ۱');
  const [newStock, setNewStock] = useState(5);
  const [newReorder, setNewReorder] = useState(2);
  const [newPrice, setNewPrice] = useState(1500000);
  const [newUnit, setNewUnit] = useState('عدد');
  const [newSupplier, setNewSupplier] = useState('');

  const categories = Array.from(new Set(spareParts.map((p) => p.category)));

  const filteredParts = spareParts.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.locationRack.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const totalInventoryValuation = spareParts.reduce(
    (sum, part) => sum + part.stockQuantity * part.unitPrice,
    0
  );

  const lowStockCount = spareParts.filter((p) => p.stockQuantity <= p.minReorderPoint).length;

  const openCreatePartModal = () => {
    setEditingPart(null);
    setNewCode('');
    setNewName('');
    setNewCat('بلبرینگ و یاتاقان');
    setNewRack('قفسه A-01 طبقه ۱');
    setNewStock(5);
    setNewReorder(2);
    setNewPrice(1500000);
    setNewUnit('عدد');
    setNewSupplier('');
    setIsAddModalOpen(true);
  };

  const openEditPartModal = (part: SparePart) => {
    setEditingPart(part);
    setNewCode(part.code);
    setNewName(part.name);
    setNewCat(part.category);
    setNewRack(part.locationRack);
    setNewStock(part.stockQuantity);
    setNewReorder(part.minReorderPoint);
    setNewPrice(part.unitPrice);
    setNewUnit(part.unit);
    setNewSupplier(part.supplier);
    setIsAddModalOpen(true);
  };

  const handleAdjustStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustStockPart || adjustAmount <= 0) return;

    const delta = adjustType === 'in' ? adjustAmount : -adjustAmount;
    updateSparePartStock(adjustStockPart.id, delta, adjustReason);
    setAdjustStockPart(null);
    setAdjustAmount(1);
  };

  const handleSavePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newName) return;

    if (editingPart) {
      updateSparePart(editingPart.id, {
        code: newCode,
        name: newName,
        category: newCat,
        locationRack: newRack,
        stockQuantity: Number(newStock) || 0,
        minReorderPoint: Number(newReorder) || 2,
        unitPrice: Number(newPrice) || 0,
        unit: newUnit,
        supplier: newSupplier || 'بازرگانی صنعتی'
      });
    } else {
      addSparePart({
        code: newCode,
        name: newName,
        category: newCat,
        locationRack: newRack,
        stockQuantity: Number(newStock) || 0,
        minReorderPoint: Number(newReorder) || 2,
        unitPrice: Number(newPrice) || 0,
        unit: newUnit,
        supplier: newSupplier || 'بازرگانی صنعتی',
        lastRestockedDate: new Date().toLocaleDateString('fa-IR')
      });
    }

    setIsAddModalOpen(false);
    setEditingPart(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-cyan-400" />
            انبارداری قطعات یدکی و لوازم مصرفی نت (Spare Parts)
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            کنترل موجودی انبار، ویرایش و مدیریت کامل قطعات در حالت آفلاین و هشدار نقطه سفارش
          </p>
        </div>

        <button
          onClick={openCreatePartModal}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition shadow-md shadow-cyan-950 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن قطعه یدکی جدید</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">ارزش کل موجودی انبار نت</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-black text-white font-mono">
            {totalInventoryValuation.toLocaleString()} <span className="text-xs font-normal text-slate-400">تومان</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">تنوع اقلام قطعات در انبار</span>
            <Boxes className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl font-black text-white">
            {spareParts.length} <span className="text-xs font-normal text-slate-400">قلم کالای فعال</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-medium">اقلام در مرز کسری (زیر حداقل)</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-xl font-black text-rose-400">
            {lowStockCount} <span className="text-xs font-normal text-slate-400">نیازمند خرید فوری</span>
          </div>
        </div>
      </div>

      {/* Filter / Search */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="md:col-span-2 relative">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="جستجوی نام قطعه، کدینگ (مثال: SP-BRG-7014) یا آدرس قفسه..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="all">همه دسته‌بندی‌های قطعات</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Parts Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 text-[11px]">
              <tr>
                <th className="p-3.5">کد و نام قطعه یدکی</th>
                <th className="p-3.5">دسته‌بندی فنی</th>
                <th className="p-3.5">محل استقرار در قفسه</th>
                <th className="p-3.5">موجودی فعلی</th>
                <th className="p-3.5">نقطه سفارش</th>
                <th className="p-3.5">قیمت واحد (تومان)</th>
                <th className="p-3.5 text-center">عملیات انبار و ویرایش</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredParts.map((part) => {
                const isLow = part.stockQuantity <= part.minReorderPoint;

                return (
                  <tr key={part.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3.5">
                      <div className="font-bold text-slate-200">{part.name}</div>
                      <div className="font-mono text-[10px] text-cyan-400">{part.code}</div>
                    </td>
                    <td className="p-3.5 text-slate-300">{part.category}</td>
                    <td className="p-3.5">
                      <span className="font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-[11px]">
                        {part.locationRack}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono">
                      <span
                        className={`font-black text-sm px-2 py-0.5 rounded ${
                          isLow
                            ? 'bg-rose-950 text-rose-300 border border-rose-700/60'
                            : 'text-emerald-400'
                        }`}
                      >
                        {part.stockQuantity} {part.unit}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-400">{part.minReorderPoint} {part.unit}</td>
                    <td className="p-3.5 font-mono text-slate-200">
                      {part.unitPrice.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setAdjustStockPart(part);
                            setAdjustType('in');
                            setAdjustReason('ورود محموله خرید');
                          }}
                          className="p-1.5 rounded-lg bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-800/60 transition cursor-pointer"
                          title="ورود کالا به انبار (+)"
                        >
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setAdjustStockPart(part);
                            setAdjustType('out');
                            setAdjustReason('خروج جهت مصرف در خط');
                          }}
                          className="p-1.5 rounded-lg bg-red-950 text-red-400 hover:bg-red-900 border border-red-800/60 transition cursor-pointer"
                          title="خروج کالا از انبار (-)"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPartModal(part)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-700 transition cursor-pointer"
                          title="ویرایش مشخصات قطعه"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetPart(part)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-950/60 border border-slate-700 transition cursor-pointer"
                          title="حذف قطعه"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustStockPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-cyan-400" />
              <span>ثبت رسید یا حواله انبار قطعه</span>
            </h3>
            <p className="text-xs text-slate-400">
              {adjustStockPart.name} ({adjustStockPart.code})
            </p>

            <form onSubmit={handleAdjustStock} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustType('in')}
                  className={`py-2 rounded-xl text-xs font-bold transition ${
                    adjustType === 'in'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  + ورود به انبار (رسید)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('out')}
                  className={`py-2 rounded-xl text-xs font-bold transition ${
                    adjustType === 'out'
                      ? 'bg-red-600 text-white shadow-md'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  - خروج از انبار (حواله)
                </button>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">تعداد ({adjustStockPart.unit}):</label>
                <input
                  type="number"
                  min="1"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">علت و شماره سند / فاکتور:</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="مثال: خرید فاکتور ۱۲۴ یا مصرف کارگاهی"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  ثبت گردش انبار
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustStockPart(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Part Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                {editingPart ? <Pencil className="w-4 h-4 text-cyan-400" /> : <Plus className="w-4 h-4 text-cyan-400" />}
                {editingPart ? `ویرایش قطعه یدکی (${editingPart.code})` : 'تعریف قطعه یدکی جدید در انبار نت'}
              </h2>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingPart(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePart} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کدینگ قطعه *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: SP-BRG-6204"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نام کامل قطعه *</label>
                  <input
                    type="text"
                    required
                    placeholder="بلبرینگ شیار عمیق دور بالا"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">دسته‌بندی قطعه</label>
                  <input
                    type="text"
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">محل قفسه در انبار</label>
                  <input
                    type="text"
                    placeholder="قفسه B-02 طبقه ۳"
                    value={newRack}
                    onChange={(e) => setNewRack(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">موجودی فعلی</label>
                  <input
                    type="number"
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">حداقل نقطه سفارش</label>
                  <input
                    type="number"
                    value={newReorder}
                    onChange={(e) => setNewReorder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">واحد سنجش</label>
                  <input
                    type="text"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">قیمت واحد (تومان)</label>
                  <input
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تامین‌کننده / برند</label>
                  <input
                    type="text"
                    placeholder="نمایندگی رسمی SKF"
                    value={newSupplier}
                    onChange={(e) => setNewSupplier(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  {editingPart ? 'ذخیره تغییرات قطعه' : 'افزودن به پایگاه انبار'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingPart(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">تایید حذف قطعه از انبار</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف قطعه <strong className="text-amber-300">«{deleteTargetPart.name}»</strong> ({deleteTargetPart.code}) اطمینان دارید؟
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  deleteSparePart(deleteTargetPart.id);
                  setDeleteTargetPart(null);
                }}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                بله، حذف شود
              </button>
              <button
                type="button"
                onClick={() => setDeleteTargetPart(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
