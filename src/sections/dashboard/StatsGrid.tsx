import { useMemo } from 'react';
import { ShoppingBag, Banknote, UserCheck, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { dbService } from '../../lib/db';
import type { Transaction, Cashier } from '../../lib/db';
import { useStoreData } from '../../hooks/useStoreData';
import { useI18n } from '../../lib/i18n';
import HelpBadge from '../../components/ui/HelpBadge';
import { periodRange, inRange, type DashPeriod } from '../../lib/dashboardPeriod';

export type { DashPeriod };

interface StatsGridProps {
  storeId: number;
  refreshTrigger: number;
  period?: DashPeriod;
}

export default function StatsGrid({ storeId, refreshTrigger, period = 'today' }: StatsGridProps) {
  const { t } = useI18n();
  const [txs] = useStoreData<Transaction[]>(dbService.getTransactions, storeId, refreshTrigger, []);
  const [cashiers] = useStoreData<Cashier[]>(dbService.getCashiers, storeId, refreshTrigger, []);

  const formatIDR = (num: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num || 0);

  const { current, previous } = useMemo(() => {
    const { from, to, prevFrom, prevTo } = periodRange(period);
    const cur = txs.filter(t => t.status !== 'Cancelled' && t.status !== 'Refunded' && inRange(t.created_at, from, to));
    const prev = period === 'all' ? [] : txs.filter(t => t.status !== 'Cancelled' && t.status !== 'Refunded' && inRange(t.created_at, prevFrom, prevTo));
    return { current: cur, previous: prev };
  }, [txs, period]);

  const sum = (arr: Transaction[]) => arr.reduce((s, t) => s + (Number(t.total_amount) || 0), 0);
  const income = sum(current);
  const prevIncome = sum(previous);
  const txCount = current.length;
  const prevTxCount = previous.length;
  const avg = txCount > 0 ? income / txCount : 0;
  const totalAllTime = sum(txs.filter(t => t.status !== 'Cancelled'));

  const growth = (curr: number, prev: number): number | null => {
    if (period === 'all') return null;
    if (prev === 0) return curr > 0 ? 100 : 0;
    return ((curr - prev) / prev) * 100;
  };

  const periodLabel: Record<DashPeriod, string> = {
    today: t('dash.pToday'), yesterday: t('dash.pYesterday'),
    week: t('dash.pWeek'), month: t('dash.pMonth'), all: t('dash.pAll'),
  };

  const statCards = [
    {
      title: `${t('dash.netRevenue')}`,
      value: formatIDR(income),
      desc: periodLabel[period],
      growth: growth(income, prevIncome),
      icon: Banknote,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100/50',
    },
    {
      title: t('dash.totalTx'),
      value: txCount.toString(),
      desc: periodLabel[period],
      growth: growth(txCount, prevTxCount),
      icon: ShoppingBag,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-100/50',
    },
    {
      title: t('dash.avgOrder'),
      value: formatIDR(avg),
      desc: periodLabel[period],
      growth: null,
      icon: TrendingUp,
      color: 'text-amber-600 bg-amber-50 border-amber-100/50',
    },
    {
      title: t('dash.totalRevenue'),
      value: formatIDR(totalAllTime),
      desc: t('dash.allTime'),
      growth: null,
      icon: UserCheck,
      color: 'text-sky-600 bg-sky-50 border-sky-100/50',
      secondary: `${cashiers.length} ${t('dash.activeCashiers')}`,
    },
  ];

  return (
    <div className="space-y-3 animate-fadeIn">
      <div className="flex items-center gap-1.5">
        <h4 className="font-bold text-slate-800 text-sm leading-none">{t('sales.summary')}</h4>
        <HelpBadge
          text="Angka mengikuti periode yang dipilih di kanan atas. Bandingkan dengan periode sebelumnya untuk melihat naik/turun."
          steps={[
            'Pilih periode: Hari Ini, Kemarin, Minggu Ini, Bulan Ini, atau Semua.',
            'Panah hijau = naik, merah = turun dibanding periode sebelumnya.',
            'Kartu terakhir = total pendapatan sepanjang waktu.',
          ]}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((c, i) => {
          const Icon = c.icon;
          const up = c.growth !== null && c.growth > 0;
          const down = c.growth !== null && c.growth < 0;
          return (
            <div key={i} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex items-start justify-between gap-3">
              <div className="text-left space-y-1 min-w-0">
                <span className="text-[10px] font-bold text-slate-400 tracking-wide block">{c.title}</span>
                <h3 className="font-extrabold text-slate-800 text-lg leading-tight truncate">{c.value}</h3>
                <p className="text-[9px] font-medium text-slate-400 leading-none">{c.desc}</p>
                {c.growth !== null && (
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold mt-0.5 ${up ? 'text-emerald-600' : down ? 'text-rose-600' : 'text-slate-400'}`}>
                    {up ? <TrendingUp className="h-3 w-3" /> : down ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                    {Math.abs(c.growth).toFixed(1)}%
                  </span>
                )}
                {'secondary' in c && c.secondary && (
                  <p className="text-[9px] font-medium text-slate-400">{c.secondary}</p>
                )}
              </div>
              <div className={`h-11 w-11 rounded-2xl border flex items-center justify-center shrink-0 ${c.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
