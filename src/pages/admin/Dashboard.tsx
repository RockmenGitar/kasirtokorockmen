import { useState } from 'react';
import { LayoutDashboard } from 'lucide-react';
import StatsGrid, { type DashPeriod } from '../../sections/dashboard/StatsGrid';
import RecentActivity from '../../sections/dashboard/RecentActivity';
import { useI18n } from '../../lib/i18n';
import HelpBadge from '../../components/ui/HelpBadge';

interface DashboardProps {
  storeId: number;
  refreshTrigger: number;
}

export default function Dashboard({ storeId, refreshTrigger }: DashboardProps) {
  const { t } = useI18n();
  const [period, setPeriod] = useState<DashPeriod>('today');

  const options: { id: DashPeriod; label: string }[] = [
    { id: 'today', label: t('dash.pToday') },
    { id: 'yesterday', label: t('dash.pYesterday') },
    { id: 'week', label: t('dash.pWeek') },
    { id: 'month', label: t('dash.pMonth') },
    { id: 'all', label: t('dash.pAll') },
  ];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-extrabold text-slate-800 text-xl leading-none flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5 text-indigo-600" />
            <span>{t('dash.title')}</span>
            <HelpBadge
              text="Ringkasan performa outlet. Pilih periode untuk melihat angka penjualan, transaksi, dan rata-rata pada rentang itu."
              steps={[
                'Pilih periode di kanan (Hari Ini, Minggu Ini, Bulan Ini, dll).',
                'Angka utama mengikuti periode yang dipilih.',
                'Buka menu Laporan untuk rekap dan grafik yang lebih detail.',
              ]}
            />
          </h2>
          <p className="text-slate-400 text-xs mt-1.5 font-medium">
            {t('dash.subtitle')}
          </p>
        </div>

        {/* Pemilih periode */}
        <div className="flex gap-1 bg-slate-100/80 border border-slate-200/60 p-1 rounded-xl text-xs font-bold text-slate-500 overflow-x-auto">
          {options.map(o => (
            <button
              key={o.id}
              onClick={() => setPeriod(o.id)}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                period === o.id ? 'bg-white text-indigo-700 shadow-sm font-extrabold' : 'hover:text-slate-700'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* DYNAMIC KPI SUMMARY CARDS */}
      <StatsGrid storeId={storeId} refreshTrigger={refreshTrigger} period={period} />

      {/* RECENT OUTLET FEED & LOGS */}
      <RecentActivity storeId={storeId} refreshTrigger={refreshTrigger} />

    </div>
  );
}
