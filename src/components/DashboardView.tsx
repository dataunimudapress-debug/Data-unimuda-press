import React, { useState } from 'react';
import { Transaction, NavigationTab } from '../types';
import { MONTHLY_TREND_DATA_2026, MONTHLY_TREND_DATA_2025, MONTHLY_TREND_DATA_2024 } from '../data/initialData';

interface DashboardViewProps {
  transactions: Transaction[];
  onNavigateTab: (tab: NavigationTab) => void;
  onOpenImageModal: (imageUrl: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  transactions,
  onNavigateTab,
  onOpenImageModal,
}) => {
  const [selectedYear, setSelectedYear] = useState<'2026' | '2025' | '2024'>('2026');

  // Get today's and current month strings
  const todayStr = new Date().toISOString().split('T')[0];
  const currentMonthStr = todayStr.substring(0, 7); // e.g. '2026-08'

  // Filter transactions for Today
  const todayTransactions = transactions.filter(t => t.date === todayStr);
  const todayRevenue = todayTransactions.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);
  const todayCount = todayTransactions.length;

  // Filter transactions for Current Month
  const thisMonthTransactions = transactions.filter(t => t.date && t.date.startsWith(currentMonthStr));
  const thisMonthRevenue = thisMonthTransactions.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);

  // Total Revenue of all transactions
  const totalAllRevenue = transactions.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);

  // Unpaid or DP transactions
  const unpaidTransactions = transactions.filter(t => t.status === 'Belum Lunas' || t.status === 'DP (50%)');
  const unpaidCount = unpaidTransactions.length;
  const unpaidTotalAmount = unpaidTransactions.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);

  // Dynamic Monthly Trend Chart Calculation
  // Dynamic Monthly Trend Chart Calculation directly from transactions
  const getDynamicChartData = (year: string) => {
    const monthsTemplate = [
      { month: 'Jan', code: '01', income: 0, count: 0 },
      { month: 'Feb', code: '02', income: 0, count: 0 },
      { month: 'Mar', code: '03', income: 0, count: 0 },
      { month: 'Apr', code: '04', income: 0, count: 0 },
      { month: 'Mei', code: '05', income: 0, count: 0 },
      { month: 'Jun', code: '06', income: 0, count: 0 },
      { month: 'Jul', code: '07', income: 0, count: 0 },
      { month: 'Agu', code: '08', income: 0, count: 0 },
      { month: 'Sep', code: '09', income: 0, count: 0 },
      { month: 'Okt', code: '10', income: 0, count: 0 },
      { month: 'Nov', code: '11', income: 0, count: 0 },
      { month: 'Des', code: '12', income: 0, count: 0 },
    ];

    // Count income & transactions per month in selected year
    transactions.forEach((t) => {
      if (t.date && t.date.startsWith(year)) {
        const parts = t.date.split('-');
        if (parts.length >= 2) {
          const mIdx = parseInt(parts[1], 10) - 1;
          if (mIdx >= 0 && mIdx < 12) {
            monthsTemplate[mIdx].income += t.totalAmount || 0;
            monthsTemplate[mIdx].count += 1;
          }
        }
      }
    });

    const maxIncome = Math.max(...monthsTemplate.map(m => m.income), 100000);

    return monthsTemplate.map((m) => {
      // If there are orders (income > 0), bar rises (20% to 100%)
      // If no orders (income === 0), bar drops to 5% (flat zero line)
      const percentageHeight = m.income > 0
        ? Math.min(100, Math.max(20, Math.round((m.income / maxIncome) * 100)))
        : 5;

      return {
        ...m,
        percentageHeight,
      };
    });
  };

  const chartData = getDynamicChartData(selectedYear);

  // Category Breakdown Stats
  const categoryCounts = transactions.reduce((acc, t) => {
    const cat = t.customerCategory || 'Umum';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  const totalCatTx = transactions.length || 1;
  const kampusPct = Math.round(((categoryCounts['Kampus'] || 0) / totalCatTx) * 100);
  const umumPct = Math.round(((categoryCounts['Umum'] || 0) / totalCatTx) * 100);
  const persyarikatanPct = Math.round(((categoryCounts['Persyarikatan'] || 0) / totalCatTx) * 100);
  const mitraPct = Math.round(((categoryCounts['Mitra'] || 0) / totalCatTx) * 100);

  const formatRupiah = (amount: number) => {
    return 'Rp ' + amount.toLocaleString('id-ID');
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Produksi':
        return 'bg-[#ffd600]/30 text-[#000000] font-bold';
      case 'Selesai':
      case 'Lunas':
        return 'bg-[#e1e3e4] text-[#414754] font-bold';
      case 'Belum Lunas':
        return 'bg-[#ffdad6] text-[#93000a] font-bold';
      default:
        return 'bg-[#edeeef] text-[#191c1d] font-bold';
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header & Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl lg:text-3xl font-extrabold text-[#191c1d] tracking-tight">
            Dashboard Overview
          </h2>
          <p className="text-sm text-[#414754] mt-1">
            Selamat datang kembali, Admin. Berikut ringkasan operasional hari ini.
          </p>
        </div>
        <button
          onClick={() => onNavigateTab('new-transaction')}
          className="bg-[#0059bb] hover:bg-[#004493] text-white font-bold px-6 py-3 rounded-full flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-98 cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-xl">add</span>
          <span>Input Transaksi Baru</span>
        </button>
      </div>

      {/* Summary Cards Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Penghasilan Hari Ini */}
        <div className="tonal-card p-6 rounded-2xl border-l-4 border-l-[#0059bb] shadow-2xs">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs font-bold text-[#414754] uppercase tracking-wider">
              Penghasilan Hari Ini
            </p>
            <span className="material-symbols-outlined text-[#0059bb] bg-[#d8e2ff] p-2 rounded-xl">
              payments
            </span>
          </div>
          <h3 className="text-2xl lg:text-3xl font-bold text-[#191c1d] mt-1">
            {formatRupiah(todayRevenue)}
          </h3>
          <p className="text-xs font-medium text-emerald-600 flex items-center gap-1 mt-3">
            <span className="material-symbols-outlined text-base">today</span>
            <span>{todayCount} Transaksi Hari Ini ({todayStr})</span>
          </p>
        </div>

        {/* Card 2: Penghasilan Bulan Ini */}
        <div className="tonal-card p-6 rounded-2xl border-l-4 border-l-[#ffd600] shadow-2xs">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs font-bold text-[#414754] uppercase tracking-wider">
              Penghasilan Bulan Ini ({currentMonthStr})
            </p>
            <span className="material-symbols-outlined text-black bg-[#ffd600] p-2 rounded-xl">
              account_balance_wallet
            </span>
          </div>
          <h3 className="text-2xl lg:text-3xl font-bold text-[#191c1d] mt-1">
            {formatRupiah(thisMonthRevenue)}
          </h3>
          <p className="text-xs font-medium text-blue-600 flex items-center gap-1 mt-3">
            <span className="material-symbols-outlined text-base">trending_up</span>
            <span>{thisMonthTransactions.length} Transaksi Bulan Ini (Total Omset: {formatRupiah(totalAllRevenue)})</span>
          </p>
        </div>

        {/* Card 3: Transaksi Belum Lunas */}
        <div className="tonal-card p-6 rounded-2xl border-l-4 border-l-[#800000] shadow-2xs">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs font-bold text-[#414754] uppercase tracking-wider">
              Transaksi Belum Lunas
            </p>
            <span className="material-symbols-outlined text-white bg-[#800000] p-2 rounded-xl">
              pending_actions
            </span>
          </div>
          <h3 className="text-2xl lg:text-3xl font-bold text-[#191c1d] mt-1">
            {unpaidCount} Order
          </h3>
          <p className="text-xs font-medium text-red-600 flex items-center gap-1 mt-3">
            <span className="material-symbols-outlined text-base">warning</span>
            <span>Total: {formatRupiah(unpaidTotalAmount)}</span>
          </p>
        </div>
      </div>

      {/* Charts & Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income Bar Chart */}
        <div className="lg:col-span-2 tonal-card p-6 rounded-2xl shadow-2xs">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-bold text-lg text-[#191c1d]">Monthly Income Trends</h4>
              <p className="text-xs text-gray-500">Statistik pendapatan cetak harian dan bulanan</p>
            </div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value as '2026' | '2025' | '2024')}
              className="bg-[#edeeef] border-none text-xs font-semibold rounded-lg px-3 py-2 outline-none cursor-pointer focus:ring-2 focus:ring-[#0059bb]"
            >
              <option value="2026">Tahun 2026 (Terbaru)</option>
              <option value="2025">Tahun 2025</option>
              <option value="2024">Tahun 2024</option>
            </select>
          </div>

          <div className="h-64 w-full flex items-end gap-1.5 md:gap-2 px-1 pt-8 border-b border-gray-200 pb-1">
            {chartData.map((item) => {
              const hasIncome = item.income > 0;
              return (
                <div
                  key={item.month}
                  className={`flex-1 transition-all duration-300 rounded-t-md relative group cursor-pointer ${
                    hasIncome
                      ? 'bg-[#800000] hover:bg-[#600000] shadow-xs'
                      : 'bg-gray-200 hover:bg-gray-300'
                  }`}
                  style={{ height: `${item.percentageHeight}%` }}
                >
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 bg-[#2e3132] text-white text-[10px] font-semibold py-1.5 px-2.5 rounded-lg transition-opacity pointer-events-none whitespace-nowrap z-20 shadow-lg text-center">
                    <p className="font-extrabold text-amber-300">{item.month} {selectedYear}</p>
                    <p className="text-[10px]">{item.count} Pesanan | {formatRupiah(item.income)}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between mt-2.5 px-1 text-[10px] text-[#414754] font-bold uppercase tracking-wider">
            {chartData.map((item) => (
              <span
                key={item.month}
                className={`flex-1 text-center ${item.income > 0 ? 'text-[#800000] font-extrabold' : 'text-gray-400'}`}
              >
                {item.month}
              </span>
            ))}
          </div>
        </div>

        {/* Order Breakdown by Customer Category */}
        <div className="tonal-card p-6 rounded-2xl shadow-2xs flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-lg text-[#191c1d] mb-1">Kategori Pelanggan</h4>
            <p className="text-xs text-gray-500 mb-5">Distribusi pesanan dari total {transactions.length} transaksi</p>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-[#191c1d] flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#0059bb]"></span>
                    Kampus
                  </span>
                  <span className="text-[#0059bb] font-mono">{kampusPct}% ({categoryCounts['Kampus'] || 0})</span>
                </div>
                <div className="w-full bg-[#e7e8e9] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-[#0059bb] h-full rounded-full transition-all duration-500" style={{ width: `${kampusPct}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-[#191c1d] flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                    Umum
                  </span>
                  <span className="text-emerald-700 font-mono">{umumPct}% ({categoryCounts['Umum'] || 0})</span>
                </div>
                <div className="w-full bg-[#e7e8e9] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full transition-all duration-500" style={{ width: `${umumPct}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-[#191c1d] flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#800000]"></span>
                    Persyarikatan
                  </span>
                  <span className="text-[#800000] font-mono">{persyarikatanPct}% ({categoryCounts['Persyarikatan'] || 0})</span>
                </div>
                <div className="w-full bg-[#e7e8e9] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-[#800000] h-full rounded-full transition-all duration-500" style={{ width: `${persyarikatanPct}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-[#191c1d] flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    Mitra
                  </span>
                  <span className="text-amber-700 font-mono">{mitraPct}% ({categoryCounts['Mitra'] || 0})</span>
                </div>
                <div className="w-full bg-[#e7e8e9] h-2.5 rounded-full overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: `${mitraPct}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#e1e3e4] bg-blue-50/60 p-3.5 rounded-xl border border-blue-100">
            <p className="text-xs text-[#191c1d] leading-relaxed">
              <strong>Info Sistem:</strong> Semua angka penghasilan & grafik pendapatan di atas terhubung secara otomatis ke data transaksi terbaru.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="tonal-card rounded-2xl overflow-hidden shadow-2xs">
        <div className="px-6 py-4 bg-[#f3f4f5] flex justify-between items-center border-b border-[#e1e3e4]">
          <h4 className="font-bold text-lg text-[#191c1d]">Transaksi Terbaru</h4>
          <button
            onClick={() => onNavigateTab('history')}
            className="text-[#0059bb] font-bold text-xs hover:underline cursor-pointer flex items-center gap-1"
          >
            <span>Lihat Semua</span>
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white text-[#414754] font-bold text-xs border-b border-[#e1e3e4] uppercase tracking-wider">
                <th className="px-6 py-4">ORDER ID</th>
                <th className="px-6 py-4">PELANGGAN</th>
                <th className="px-6 py-4">TIPE ORDER</th>
                <th className="px-6 py-4">TOTAL</th>
                <th className="px-6 py-4">STATUS</th>
                <th className="px-6 py-4 text-right">DESAIN</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-[#e1e3e4]">
              {transactions.slice(0, 5).map((t) => (
                <tr key={t.id} className="hover:bg-[#f3f4f5] transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-[#0059bb]">{t.orderId}</td>
                  <td className="px-6 py-4 font-semibold text-[#191c1d]">{t.customerName}</td>
                  <td className="px-6 py-4 text-[#414754]">{t.orderType}</td>
                  <td className="px-6 py-4 font-mono font-bold">{formatRupiah(t.totalAmount)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[11px] uppercase tracking-wider ${getStatusBadgeClass(t.status)}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {t.imageUrl ? (
                      <button
                        onClick={() => onOpenImageModal(t.imageUrl)}
                        className="inline-flex items-center gap-1 text-xs text-[#0059bb] font-semibold hover:underline"
                      >
                        <span className="material-symbols-outlined text-base">visibility</span>
                        <span>Lihat</span>
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
