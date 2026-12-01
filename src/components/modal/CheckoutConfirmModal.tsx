import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import Modal from '../ui/Modal';
import { useI18n } from '../../lib/i18n';

export interface ConfirmCartItem {
  name: string;
  quantity: number;
  price: number;
  discount?: number;
}

interface CheckoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: ConfirmCartItem[];
  total: number;
  /** Judul paket aktif (bila keranjang berasal dari template paket). */
  packageTitle?: string;
  onAddMore: () => void;
  onConfirm: (usePackageTitle: boolean) => void;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(Math.round(n || 0));

export default function CheckoutConfirmModal({
  isOpen, onClose, items, total, packageTitle, onAddMore, onConfirm,
}: CheckoutConfirmModalProps) {
  const { t } = useI18n();
  const [usePackageTitle, setUsePackageTitle] = useState(true);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('pos.confirmTitle')}
      description={t('pos.confirmSubtitle')}
      maxWidth="md"
    >
      {/* Daftar item */}
      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 max-h-64 overflow-y-auto space-y-2">
        {items.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">{t('pos.emptyCart')}</p>
        ) : items.map((item, i) => (
          <div key={i} className="flex justify-between text-[11px] font-semibold text-slate-600 gap-2">
            <span className="truncate">{item.quantity}× {item.name}</span>
            <span className="shrink-0">
              Rp {fmt(item.price * item.quantity - (item.discount || 0))}
              {item.discount ? <span className="text-rose-500 ml-1 font-bold">-{fmt(item.discount)}</span> : null}
            </span>
          </div>
        ))}
      </div>

      <div className="flex justify-between text-sm font-extrabold text-slate-800 pt-3 mt-1">
        <span>{t('common.total')}</span>
        <span>Rp {fmt(total)}</span>
      </div>

      {/* Opsi judul paket pada struk */}
      {packageTitle && (
        <label className="flex items-start gap-2.5 mt-4 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-3 cursor-pointer">
          <input
            type="checkbox"
            checked={usePackageTitle}
            onChange={e => setUsePackageTitle(e.target.checked)}
            className="h-4 w-4 rounded mt-0.5 accent-amber-600"
          />
          <span className="text-[11px] font-semibold text-amber-800 leading-snug">
            {t('pos.usePackageTitle')}
            <span className="block font-extrabold text-amber-900 mt-0.5">{packageTitle}</span>
          </span>
        </label>
      )}

      {/* Aksi */}
      <div className="flex gap-2 mt-5">
        <button
          onClick={onAddMore}
          className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          <Plus className="h-4 w-4" />
          {t('pos.addMoreProduct')}
        </button>
        <button
          onClick={() => onConfirm(!!packageTitle && usePackageTitle)}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-200 cursor-pointer transition-all hover:scale-[1.01]"
        >
          {t('pos.confirmPay')}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </Modal>
  );
}
