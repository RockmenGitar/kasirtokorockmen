import { useState, useEffect } from 'react';
import { Check, Printer, X, QrCode, Landmark, Banknote, Copy } from 'lucide-react';
import { authService } from '../../lib/db';
import type { Transaction } from '../../lib/db';
import { useI18n } from '../../lib/i18n';
import { paymentKey } from '../../lib/labels';
import Modal from '../ui/Modal';

interface OrderSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  storeId: number;
}

const BANKS = [
  { code: 'BCA', name: 'BCA', account: '1234567890' },
  { code: 'MANDIRI', name: 'Mandiri', account: '1234567890' },
  { code: 'BRI', name: 'BRI', account: '1234567890' },
  { code: 'BNI', name: 'BNI', account: '1234567890' },
  { code: 'CIMB', name: 'CIMB Niaga', account: '1234567890' },
];

export default function OrderSuccessModal({ isOpen, onClose, transaction, storeId }: OrderSuccessModalProps) {
  const { t } = useI18n();
  const [storeName, setStoreName] = useState('KasirToko');
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId) return;
    authService.getStoreById(storeId).then(store => { if (store) setStoreName(store.name); }).catch(() => {});
  }, [storeId]);

  if (!transaction) return null;

  const grandTotal = Number(transaction.total_amount);
  const paid = Number(transaction.paid_amount ?? grandTotal);
  const change = Number(transaction.change_amount ?? Math.max(0, paid - grandTotal));
  const isCash = transaction.payment_method === 'Cash';
  const isQris = transaction.payment_method === 'QRIS';
  const isTransfer = transaction.payment_method === 'Transfer';

  const qrisData = `https://kasirtoko.id/pay/${transaction.order_id}?amount=${Math.round(grandTotal)}`;
  const qrisImage = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrisData)}`;

  const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(Math.round(n || 0));

  const formatDate = (isoString?: string) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    });
  };
  const formatShortDate = (isoString?: string) => {
    if (!isoString) return '-';
    return new Date(isoString).toLocaleString('id-ID', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    });
  };

  const copyText = (text: string, key: string) => {
    try { navigator.clipboard?.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1500); } catch {}
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak struk.');
      return;
    }
    printWindow.document.write(`
      <html><head><title>Struk - ${transaction.order_id}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: monospace; font-size: 11px; padding: 24px 20px; max-width: 300px; margin: 0 auto; color: #333; }
        .center { text-align: center; }
        .store-name { font-size: 15px; font-weight: 800; letter-spacing: 1px; }
        .subtitle { font-size: 8px; color: #999; letter-spacing: 2px; margin-top: 3px; }
        hr { border: none; border-top: 1px dashed #ccc; margin: 10px 0; }
        hr.solid { border-top: 1px solid #555; }
        .row { display: flex; justify-content: space-between; margin: 3px 0; }
        .label { color: #888; }
        .item-name { font-weight: 600; }
        .item-sub { font-size: 9px; color: #999; margin: 1px 0 2px; }
        .item-note { font-size: 9px; color: #888; font-style: italic; margin-bottom: 4px; }
        .item-note span { font-style: normal; font-weight: 600; }
        .total-row { font-size: 14px; font-weight: 800; margin: 6px 0; }
        .status { display: inline-block; border: 1.5px solid #333; padding: 3px 12px; font-size: 10px; font-weight: 800; letter-spacing: 2px; margin: 8px 0; }
        .footer { font-size: 8px; color: #aaa; margin-top: 6px; }
        @media print { body { padding: 0; } }
      </style>
      </head><body>
      <div class="center" style="margin-bottom:12px">
        <div class="store-name">${storeName.toUpperCase()}</div>
        <div class="subtitle">STRUK RESMI PEMBAYARAN</div>
      </div>
      <hr>
      <div style="margin:8px 0">
        <div class="row"><span class="label">No. Invoice</span><span style="font-weight:700">${transaction.order_id}</span></div>
        <div class="row"><span class="label">Tanggal</span><span>${formatShortDate(transaction.created_at)}</span></div>
        <div class="row"><span class="label">Customer</span><span style="font-weight:700">${transaction.customer_name}</span></div>
        ${transaction.cashier_name ? `<div class="row"><span class="label">Kasir</span><span style="font-weight:700">${transaction.cashier_name}</span></div>` : ''}
        <div class="row"><span class="label">Pembayaran</span><span style="font-weight:700">${transaction.payment_method}</span></div>
        ${transaction.package_title ? `<div class="row"><span class="label">Paket</span><span style="font-weight:700">${transaction.package_title}</span></div>` : ''}
      </div>
      <hr>
      <div style="font-size:8px;color:#aaa;font-weight:700;letter-spacing:1px;margin-bottom:6px">DETAIL PESANAN</div>
      ${(transaction.items ?? []).map(item => `
        <div class="row item-name">
          <span>${item.name}</span>
          <span>Rp ${fmt(item.price * item.quantity)}</span>
        </div>
        <div class="item-sub">${item.quantity}x @ Rp ${fmt(item.price)}</div>
        ${item.note ? `<div class="item-note"><span>Catatan:</span> ${item.note}</div>` : ''}
      `).join('')}
      <hr>
      <div class="row total-row"><span>TOTAL</span><span>Rp ${fmt(grandTotal)}</span></div>
      ${isCash ? `<div class="row"><span class="label">Tunai</span><span>Rp ${fmt(paid)}</span></div>
      <div class="row"><span class="label">Kembali</span><span>Rp ${fmt(change)}</span></div>` : ''}
      <hr>
      <div class="center" style="margin-top:10px">
        <div class="status">${transaction.status === 'Success' ? 'LUNAS' : transaction.status.toUpperCase()}</div>
        <div class="footer" style="margin-top:8px">${formatDate(transaction.created_at)}</div>
        <div class="footer" style="margin-top:4px">Terima kasih atas kunjungan Anda!</div>
        <div class="footer" style="margin-top:2px">Powered by KasirToko</div>
      </div>
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('pay.doneTitle')}
      description={t('pay.doneSubtitle')}
    >
      <div className="text-center">
        {/* Icon sukses */}
        <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100/50">
          <Check className="h-8 w-8" />
        </div>

        {/* Ringkasan total */}
        <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl my-4 text-left space-y-2 text-xs">
          <div className="flex justify-between font-semibold text-slate-500">
            <span>{t('pay.invoiceNo')}</span>
            <span className="font-mono font-bold text-slate-700">{transaction.order_id}</span>
          </div>
          <div className="flex justify-between font-semibold text-slate-500">
            <span>{t('pay.customer')}</span>
            <span className="font-bold text-slate-700">{transaction.customer_name}</span>
          </div>
          {transaction.package_title && (
            <div className="flex justify-between font-semibold text-slate-500">
              <span>Paket</span>
              <span className="font-extrabold text-amber-700">{transaction.package_title}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-slate-500">
            <span>{t('pay.method')}</span>
            <span className="font-extrabold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-md text-[10px] uppercase">
              {t(paymentKey(transaction.payment_method))}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-slate-500 pt-2 border-t border-slate-200">
            <span className="font-extrabold text-slate-700">{t('common.total')}</span>
            <span className="font-extrabold text-slate-900 text-base">Rp {fmt(grandTotal)}</span>
          </div>

          {/* Tunai: uang diterima & kembalian */}
          {isCash && (
            <>
              <div className="flex justify-between font-semibold text-slate-500">
                <span>{t('pay.paid')}</span>
                <span className="font-semibold text-slate-600">Rp {fmt(paid)}</span>
              </div>
              <div className="flex justify-between items-center bg-emerald-50 border border-emerald-100 rounded-lg px-2.5 py-1.5">
                <span className="font-bold text-emerald-700">{t('pay.change')}</span>
                <span className="font-extrabold text-emerald-700 text-base">Rp {fmt(change)}</span>
              </div>
            </>
          )}

          {/* Detail item */}
          {transaction.items && transaction.items.length > 0 && (
            <div className="pt-3 mt-1 border-t border-slate-200 space-y-2">
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Detail Pesanan</span>
              {transaction.items.map((item, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-700 flex-1 mr-2 truncate">{item.name}</span>
                    <span className="font-bold text-slate-500 shrink-0">×{item.quantity}</span>
                  </div>
                  {item.note && (
                    <p className="text-[9px] text-slate-400 italic">
                      <span className="font-semibold not-italic">Catatan:</span> {item.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* QRIS */}
        {isQris && (
          <div className="pb-4">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center justify-center gap-1.5 mb-1">
              <QrCode className="h-3.5 w-3.5" /> {t('pay.qrisTitle')}
            </span>
            <p className="text-[10px] text-slate-400 mb-2 px-2">{t('pay.qrisHint')}</p>
            <div className="h-44 w-44 bg-white border border-slate-200 rounded-2xl mx-auto flex items-center justify-center p-2 shadow-inner">
              <img src={qrisImage} alt="QRIS" className="h-full w-full object-contain" />
            </div>
            <p className="text-sm font-extrabold text-slate-800 mt-2">Rp {fmt(grandTotal)}</p>
          </div>
        )}

        {/* Transfer: tombol bank */}
        {isTransfer && (
          <div className="pb-4 text-left">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <Landmark className="h-3.5 w-3.5" /> {t('pay.transferTitle')}
            </span>
            <p className="text-[10px] text-slate-400 mb-2">{t('pay.transferHint')}</p>
            <div className="space-y-1.5">
              {BANKS.map(b => (
                <button
                  key={b.code}
                  onClick={() => copyText(b.account, b.code)}
                  className="w-full flex items-center justify-between gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl px-3 py-2.5 cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Banknote className="h-4 w-4 text-slate-400" />
                    <span className="text-xs font-bold text-slate-700">{b.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="text-xs font-mono font-bold text-slate-800">{b.account}</span>
                    <Copy className={`h-3.5 w-3.5 ${copied === b.code ? 'text-emerald-500' : 'text-slate-300'}`} />
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 mt-2">Nominal: <span className="font-bold text-slate-700">Rp {fmt(grandTotal)}</span></p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex-1 bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl cursor-pointer shadow-md transition-all hover:scale-[1.01] flex items-center justify-center gap-2"
          >
            <Printer className="h-4 w-4" />
            {t('pay.print')}
          </button>
          <button
            onClick={onClose}
            className="px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2"
          >
            {t('pay.newOrder')}
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
