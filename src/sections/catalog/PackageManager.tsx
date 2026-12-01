import { useState } from 'react';
import { Package, Plus, Pencil, Trash2, X, Loader2, Check } from 'lucide-react';
import { dbService } from '../../lib/db';
import type { Product, ProductPackage, PackageItem } from '../../lib/db';
import { useStoreData } from '../../hooks/useStoreData';
import HelpBadge from '../../components/ui/HelpBadge';

interface PackageManagerProps {
  storeId: number;
  refreshTrigger: number;
  products: Product[];
  onRefresh: () => void;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(Math.round(n || 0));

export default function PackageManager({ storeId, refreshTrigger, products, onRefresh }: PackageManagerProps) {
  const [packages] = useStoreData<ProductPackage[]>(dbService.getPackages, storeId, refreshTrigger, []);
  const [editing, setEditing] = useState<ProductPackage | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const remove = async (pkg: ProductPackage) => {
    if (!confirm(`Hapus paket "${pkg.name}"?`)) return;
    await dbService.deletePackage(pkg.id, storeId);
    onRefresh();
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-indigo-50 rounded-lg flex items-center justify-center">
            <Package className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight flex items-center gap-1.5">
              Template Paket
              <HelpBadge
                text="Paket adalah gabungan beberapa produk dengan harga/diskon khusus. Klik paket di kasir untuk memasukkan semua produknya sekaligus."
                steps={[
                  'Klik Tambah untuk membuat paket baru.',
                  'Isi judul (mis. "Gitar Custom 500K"), pilih produk, lalu atur diskon bila ada.',
                  'Di kasir, klik paket untuk memasukkannya ke keranjang.',
                ]}
              />
            </h3>
            <p className="text-[9px] text-slate-400 font-medium mt-0.5">{packages.length} paket</p>
          </div>
        </div>
        <button
          onClick={() => { setEditing(null); setIsOpen(true); }}
          className="flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold text-[10px] px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
        >
          <Plus className="h-3 w-3" /> Tambah
        </button>
      </div>

      {packages.length === 0 ? (
        <p className="text-[10px] text-slate-300 font-medium py-3 text-center">Belum ada paket.</p>
      ) : (
        <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
          {packages.map(pkg => (
            <div key={pkg.id} className="flex items-center gap-2.5 py-2 px-2.5 rounded-xl hover:bg-slate-50 group">
              <div className="h-8 w-8 bg-indigo-50 rounded-lg flex items-center justify-center shrink-0">
                <Package className="h-3.5 w-3.5 text-indigo-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-700 truncate">{pkg.name}</p>
                <p className="text-[10px] text-slate-400 truncate">
                  {pkg.items.length} produk{pkg.discount_value > 0 ? ` · diskon ${pkg.discount_type === 'percentage' ? `${pkg.discount_value}%` : `Rp ${fmt(pkg.discount_value)}`}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => { setEditing(pkg); setIsOpen(true); }} className="h-7 w-7 rounded-lg hover:bg-indigo-50 hover:text-indigo-600 text-slate-300 flex items-center justify-center cursor-pointer"><Pencil className="h-3 w-3" /></button>
                <button onClick={() => remove(pkg)} className="h-7 w-7 rounded-lg hover:bg-rose-50 hover:text-rose-600 text-slate-300 flex items-center justify-center cursor-pointer"><Trash2 className="h-3 w-3" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isOpen && (
        <PackageModal
          pkg={editing}
          storeId={storeId}
          products={products}
          onClose={() => setIsOpen(false)}
          onDone={() => { setIsOpen(false); onRefresh(); }}
        />
      )}
    </div>
  );
}

function PackageModal({ pkg, storeId, products, onClose, onDone }: {
  pkg: ProductPackage | null; storeId: number; products: Product[]; onClose: () => void; onDone: () => void;
}) {
  const [name, setName] = useState(pkg?.name || '');
  const [items, setItems] = useState<PackageItem[]>(pkg?.items || []);
  const [discType, setDiscType] = useState<'nominal' | 'percentage'>(pkg?.discount_type || 'nominal');
  const [discValue, setDiscValue] = useState(pkg ? String(pkg.discount_value) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const addProduct = (p: Product) => {
    setItems(prev => {
      const exists = prev.find(i => i.product_id === p.id);
      if (exists) return prev.map(i => i.product_id === p.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { product_id: p.id, product_name: p.name, quantity: 1, price: p.price, cost: p.cost ?? 0 }];
    });
    setSearch('');
  };

  const results = search.trim()
    ? products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 6)
    : [];

  const submit = async () => {
    if (!name.trim()) { setError('Judul paket wajib diisi.'); return; }
    if (items.length === 0) { setError('Pilih minimal satu produk.'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        name: name.trim(),
        items,
        discount_type: discType,
        discount_value: Number(discValue) || 0,
        active: true,
      };
      if (pkg) await dbService.updatePackage(pkg.id, payload, storeId);
      else await dbService.addPackage(payload, storeId);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan paket.');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-slate-800 text-base">{pkg ? 'Edit Paket' : 'Tambah Paket'}</h3>
          <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer"><X className="h-4 w-4" /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Judul Paket</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder='Mis. "Gitar Custom 500K"' className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800" />
          </div>

          <div>
            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Produk dalam Paket</label>
            <div className="relative">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari produk untuk ditambahkan..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800" />
              {results.length > 0 && (
                <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-slate-100 rounded-xl shadow-lg overflow-hidden">
                  {results.map(p => (
                    <button key={p.id} onClick={() => addProduct(p)} className="w-full text-left px-3 py-2 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                      {p.name} · Rp {fmt(p.price)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-2 space-y-1.5">
              {items.map(it => (
                <div key={it.product_id} className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                  <span className="flex-1 text-xs font-semibold text-slate-700 truncate">{it.product_name}</span>
                  <input
                    type="number" min={1} value={it.quantity}
                    onChange={e => setItems(prev => prev.map(x => x.product_id === it.product_id ? { ...x, quantity: Math.max(1, Number(e.target.value) || 1) } : x))}
                    className="w-16 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 text-center"
                  />
                  <button onClick={() => setItems(prev => prev.filter(x => x.product_id !== it.product_id))} className="h-7 w-7 rounded-lg hover:bg-rose-50 hover:text-rose-500 text-slate-300 flex items-center justify-center cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
              {items.length === 0 && <p className="text-[10px] text-slate-300 font-medium py-1">Belum ada produk.</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Tipe Diskon Paket</label>
              <select value={discType} onChange={e => setDiscType(e.target.value as 'nominal' | 'percentage')} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800">
                <option value="nominal">Nominal (Rp)</option>
                <option value="percentage">Persentase (%)</option>
              </select>
            </div>
            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Nilai Diskon</label>
              <input type="number" value={discValue} onChange={e => setDiscValue(e.target.value)} placeholder="0" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800" />
            </div>
          </div>
        </div>

        {error && <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3.5 py-2.5 mt-3">{error}</p>}

        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} disabled={saving} className="px-4 py-2.5 rounded-xl text-[11px] font-bold text-slate-500 border border-slate-200 hover:bg-slate-50 cursor-pointer">Batal</button>
          <button onClick={submit} disabled={saving} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Simpan
          </button>
        </div>
      </div>
    </div>
  );
}
