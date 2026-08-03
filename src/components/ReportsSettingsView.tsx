import React, { useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Transaction, RoundingOption } from '../types';
import { CATEGORY_PRICING_TABLE } from '../utils/pricing';

interface ReportsSettingsViewProps {
  transactions: Transaction[];
  currentRoundingOption: RoundingOption;
  currentRoundingEnabled: boolean;
  onSaveRoundingConfig: (option: RoundingOption, enabled: boolean) => void;
}

export const ReportsSettingsView: React.FC<ReportsSettingsViewProps> = ({
  transactions,
  currentRoundingOption,
  currentRoundingEnabled,
  onSaveRoundingConfig,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [fromDate, setFromDate] = useState('2024-01-01');
  const [toDate, setToDate] = useState(todayStr);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [selectedRounding, setSelectedRounding] = useState<RoundingOption>(currentRoundingOption);
  const [roundingEnabled, setRoundingEnabled] = useState(currentRoundingEnabled);
  const [savedSuccessMessage, setSavedSuccessMessage] = useState(false);
  const [reportNotification, setReportNotification] = useState<string | null>(null);

  const formatRupiah = (num: number) => {
    return 'Rp ' + num.toLocaleString('id-ID');
  };

  const getCategoryLabel = (catKey: string) => {
    switch (catKey) {
      case 'KAMPUS_UMUM':
        return 'Kampus & Umum';
      case 'PERSYARIKATAN':
        return 'Persyarikatan';
      case 'MITRA':
        return 'Mitra';
      case 'KAMPUS':
        return 'Kampus';
      case 'UMUM':
        return 'Umum';
      case 'ALL':
      default:
        return 'Semua Kategori';
    }
  };

  const getFilteredTransactions = () => {
    return transactions.filter((t) => {
      if (!t) return false;
      if (t.date && (t.date < fromDate || t.date > toDate)) {
        return false;
      }
      if (selectedCategoryFilter === 'KAMPUS_UMUM') {
        return t.customerCategory === 'Kampus' || t.customerCategory === 'Umum';
      }
      if (selectedCategoryFilter === 'PERSYARIKATAN') {
        return t.customerCategory === 'Persyarikatan';
      }
      if (selectedCategoryFilter === 'MITRA') {
        return t.customerCategory === 'Mitra';
      }
      if (selectedCategoryFilter === 'KAMPUS') {
        return t.customerCategory === 'Kampus';
      }
      if (selectedCategoryFilter === 'UMUM') {
        return t.customerCategory === 'Umum';
      }
      return true; // 'ALL'
    });
  };

  const handleDownloadPdf = () => {
    try {
      const filtered = getFilteredTransactions();
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const categoryLabel = getCategoryLabel(selectedCategoryFilter);

      // Header Brand
      doc.setFillColor(128, 0, 0); // Maroon #800000
      doc.rect(0, 0, 297, 22, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.text('UNIMUDA PRESS - LAPORAN PERIODE TRANSAKSI', 14, 14);

      // Period & Category Info
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(60, 60, 60);
      doc.text(`Kategori Pelanggan: ${categoryLabel}`, 14, 30);
      doc.text(`Periode Laporan: ${fromDate} s/d ${toDate}`, 14, 35);
      doc.text(`Tanggal Export: ${new Date().toLocaleDateString('id-ID')} | Total Transaksi: ${filtered.length} item`, 14, 40);

      const totalRevenue = filtered.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
      const totalLunas = filtered.filter(t => t.status === 'Lunas' || t.status === 'Selesai').reduce((sum, t) => sum + t.totalAmount, 0);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(128, 0, 0);
      doc.text(`Total Omset: ${formatRupiah(totalRevenue)}`, 200, 30);
      doc.setTextColor(0, 128, 0);
      doc.text(`Total Lunas/Selesai: ${formatRupiah(totalLunas)}`, 200, 35);

      // Table Data
      const tableRows = filtered.map((t, index) => [
        index + 1,
        t.orderId || '-',
        t.date || '-',
        t.customerName || '-',
        t.customerCategory || '-',
        `${t.orderType}${t.useFrame ? ' (+Rangka)' : ''}`,
        `${t.lengthMeters}m x ${t.widthMeters}m (${t.qty}x)`,
        formatRupiah(t.totalAmount || 0),
        t.status || '-',
      ]);

      autoTable(doc, {
        startY: 45,
        head: [['No', 'ID Order', 'Tanggal', 'Pelanggan', 'Kategori', 'Jenis Layanan', 'Ukuran & Qty', 'Total (Rp)', 'Status']],
        body: tableRows,
        headStyles: {
          fillColor: [128, 0, 0],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 9,
        },
        alternateRowStyles: {
          fillColor: [248, 249, 250],
        },
        styles: {
          fontSize: 8.5,
          cellPadding: 3,
        },
        columnStyles: {
          0: { cellWidth: 12 },
          1: { cellWidth: 25 },
          2: { cellWidth: 25 },
          3: { cellWidth: 45 },
          4: { cellWidth: 30 },
          5: { cellWidth: 45 },
          6: { cellWidth: 35 },
          7: { cellWidth: 32, fontStyle: 'bold' },
          8: { cellWidth: 25 },
        },
        foot: [
          [
            '',
            '',
            '',
            '',
            '',
            '',
            'TOTAL PENDAPATAN:',
            formatRupiah(totalRevenue),
            `${filtered.length} Transaksi`,
          ],
        ],
        footStyles: {
          fillColor: [240, 240, 240],
          textColor: [128, 0, 0],
          fontStyle: 'bold',
          fontSize: 9,
        },
      });

      const cleanCatName = categoryLabel.replace(/[\s&/]+/g, '_');
      doc.save(`Laporan_UnimudaPress_${cleanCatName}_${fromDate}_sd_${toDate}.pdf`);
      setReportNotification(`File PDF Laporan (${categoryLabel}) periode ${fromDate} s/d ${toDate} berhasil di-download!`);
      setTimeout(() => setReportNotification(null), 5000);
    } catch (err) {
      console.error('PDF Generation error:', err);
      setReportNotification('Gagal mengunduh file PDF. Silakan coba lagi.');
    }
  };

  const handleDownloadExcel = () => {
    try {
      const filtered = getFilteredTransactions();
      const categoryLabel = getCategoryLabel(selectedCategoryFilter);

      // Create CSV with UTF-8 BOM so Excel opens accented characters and numbers cleanly
      let csv = '\uFEFF';
      csv += 'LAPORAN TRANSAKSI UNIMUDA PRESS\n';
      csv += `Kategori Pelanggan:,${categoryLabel}\n`;
      csv += `Periode Laporan:,${fromDate} s/d ${toDate}\n`;
      csv += `Tanggal Export:,${new Date().toLocaleDateString('id-ID')}\n`;
      csv += `Total Transaksi:,${filtered.length}\n\n`;

      csv += 'No,ID Order,Tanggal,Nama Pelanggan,Kategori,Jenis Layanan,Pakai Rangka,Panjang (m),Lebar (m),Luas (m2),Qty,Harga/m (Rp),Total (Rp),Status,Catatan\n';

      let totalRevenue = 0;
      filtered.forEach((t, idx) => {
        totalRevenue += t.totalAmount || 0;
        const area = (t.lengthMeters * t.widthMeters).toFixed(2);
        const useFrameStr = t.useFrame ? 'Ya (+100.000)' : 'Tidak';
        const cleanNotes = (t.notes || '').replace(/"/g, '""');

        csv += `${idx + 1},"${t.orderId || ''}","${t.date || ''}","${t.customerName || ''}","${t.customerCategory || ''}","${t.orderType || ''}","${useFrameStr}",${t.lengthMeters},${t.widthMeters},${area},${t.qty},${t.pricePerMeter},${t.totalAmount},"${t.status}","${cleanNotes}"\n`;
      });

      csv += `\n,,,,,,,,,,,TOTAL OMSET:,${totalRevenue},,\n`;

      const cleanCatName = categoryLabel.replace(/[\s&/]+/g, '_');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_UnimudaPress_${cleanCatName}_${fromDate}_sd_${toDate}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setReportNotification(`File Excel/CSV Laporan (${categoryLabel}) periode ${fromDate} s/d ${toDate} berhasil di-download!`);
      setTimeout(() => setReportNotification(null), 5000);
    } catch (err) {
      console.error('Excel Download error:', err);
      setReportNotification('Gagal mengunduh file Excel. Silakan coba lagi.');
    }
  };

  const handleSaveConfig = () => {
    onSaveRoundingConfig(selectedRounding, roundingEnabled);
    setSavedSuccessMessage(true);
    setTimeout(() => setSavedSuccessMessage(false), 3000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Section */}
      <div>
        <h2 className="text-2xl lg:text-3xl font-extrabold text-[#191c1d] tracking-tight">
          Reports & Settings
        </h2>
        <p className="text-sm text-[#414754] mt-1">
          Konfigurasi aturan tarif cetak per meter dan pembulatan transaksi Unimuda Press.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section 1: Aturan Tarif Otomatis per Meter */}
          <div className="bg-white border border-[#e1e3e4] p-6 rounded-2xl shadow-2xs">
            <div className="flex items-center gap-2 mb-4 text-[#0059bb]">
              <span className="material-symbols-outlined">sell</span>
              <h3 className="font-bold text-[#191c1d] text-base">
                Aturan Tarif Otomatis Per Meter
              </h3>
            </div>

            <div className="overflow-x-auto mb-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f3f4f5] text-[#414754] text-xs font-bold uppercase border-b border-[#e1e3e4]">
                    <th className="px-4 py-3">KATEGORI PELANGGAN</th>
                    <th className="px-4 py-3">DESAIN + CETAK</th>
                    <th className="px-4 py-3">CETAK SAJA</th>
                    <th className="px-4 py-3">KETERANGAN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e1e3e4] text-sm">
                  {CATEGORY_PRICING_TABLE.map((row) => (
                    <tr key={row.category} className="hover:bg-[#f8f9fa] transition-colors">
                      <td className="px-4 py-3.5 font-bold text-[#191c1d]">{row.category}</td>
                      <td className="px-4 py-3.5 font-mono text-[#0059bb] font-bold">
                        {row.designPrint ? formatRupiah(row.designPrint) + '/m²' : <span className="text-gray-400 font-normal italic">- (Tidak Ada)</span>}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#0059bb] font-bold">
                        {formatRupiah(row.printOnly)}/m²
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#414754]">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3.5 bg-blue-50/80 rounded-xl border border-blue-200 flex items-start gap-3">
              <span className="material-symbols-outlined text-[#0059bb] text-xl shrink-0 mt-0.5">
                info
              </span>
              <p className="text-xs text-[#191c1d] leading-relaxed">
                <strong>Sistem Otomatis:</strong> Saat menginput transaksi baru, memilih Kategori Pelanggan & Layanan akan langsung mengisi tarif per meter secara presisi sesuai tabel di atas.
              </p>
            </div>
          </div>

          {/* Section 2: Generate Reports */}
          <div className="bg-white border border-[#e1e3e4] p-6 rounded-2xl shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e1e3e4] pb-4">
              <div className="flex items-center gap-2 text-[#800000]">
                <span className="material-symbols-outlined text-xl">assessment</span>
                <h3 className="font-extrabold text-base text-[#191c1d]">
                  Export & Download Laporan
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('2024-01-01');
                    setToDate(todayStr);
                  }}
                  className={`px-3 py-1 rounded-full border cursor-pointer transition-colors ${
                    fromDate === '2024-01-01' && toDate === todayStr
                      ? 'bg-[#800000] text-white border-[#800000]'
                      : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  2024 s/d Terbaru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('2024-01-01');
                    setToDate('2024-12-31');
                  }}
                  className={`px-3 py-1 rounded-full border cursor-pointer transition-colors ${
                    fromDate === '2024-01-01' && toDate === '2024-12-31'
                      ? 'bg-[#800000] text-white border-[#800000]'
                      : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  Thn 2024
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('2025-01-01');
                    setToDate('2025-12-31');
                  }}
                  className={`px-3 py-1 rounded-full border cursor-pointer transition-colors ${
                    fromDate === '2025-01-01' && toDate === '2025-12-31'
                      ? 'bg-[#800000] text-white border-[#800000]'
                      : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  Thn 2025
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('2026-01-01');
                    setToDate(todayStr);
                  }}
                  className={`px-3 py-1 rounded-full border cursor-pointer transition-colors ${
                    fromDate === '2026-01-01' && toDate === todayStr
                      ? 'bg-[#800000] text-white border-[#800000]'
                      : 'bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  Thn 2026
                </button>
              </div>
            </div>

            {/* Category Filter Selection */}
            <div>
              <label className="block text-xs font-bold text-[#191c1d] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-[#800000]">filter_alt</span>
                <span>PILIH KATEGORI PELANGGAN (DATA LAPORAN):</span>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('ALL')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                    selectedCategoryFilter === 'ALL'
                      ? 'bg-[#800000] text-white border-[#800000] shadow-2xs'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-xs font-extrabold flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">grid_view</span>
                    <span>Semua Kategori</span>
                  </span>
                  <span className={`text-[10px] ${selectedCategoryFilter === 'ALL' ? 'text-red-100' : 'text-gray-500'}`}>
                    Kampus, Umum, Persyarikatan, Mitra
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('KAMPUS_UMUM')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                    selectedCategoryFilter === 'KAMPUS_UMUM'
                      ? 'bg-[#800000] text-white border-[#800000] shadow-2xs'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-xs font-extrabold flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">school</span>
                    <span>Kampus & Umum</span>
                  </span>
                  <span className={`text-[10px] ${selectedCategoryFilter === 'KAMPUS_UMUM' ? 'text-red-100' : 'text-gray-500'}`}>
                    Data Kampus / Umum
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('PERSYARIKATAN')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                    selectedCategoryFilter === 'PERSYARIKATAN'
                      ? 'bg-[#800000] text-white border-[#800000] shadow-2xs'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-xs font-extrabold flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">corporate_fare</span>
                    <span>Persyarikatan</span>
                  </span>
                  <span className={`text-[10px] ${selectedCategoryFilter === 'PERSYARIKATAN' ? 'text-red-100' : 'text-gray-500'}`}>
                    Data Persyarikatan
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('MITRA')}
                  className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                    selectedCategoryFilter === 'MITRA'
                      ? 'bg-[#800000] text-white border-[#800000] shadow-2xs'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-xs font-extrabold flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">handshake</span>
                    <span>Mitra</span>
                  </span>
                  <span className={`text-[10px] ${selectedCategoryFilter === 'MITRA' ? 'text-red-100' : 'text-gray-500'}`}>
                    Data Mitra Kerjasama
                  </span>
                </button>
              </div>

              {/* Sub-selector for granular choice if needed */}
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <span className="font-semibold">Opsi Spesifik:</span>
                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="bg-white border border-[#c1c6d7] rounded-lg px-2.5 py-1 text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-[#0059bb]"
                >
                  <option value="ALL">Semua Kategori Pelanggan</option>
                  <option value="KAMPUS_UMUM">Kampus & Umum (Gabungan)</option>
                  <option value="PERSYARIKATAN">Persyarikatan</option>
                  <option value="MITRA">Mitra</option>
                  <option value="KAMPUS">Kampus Saja</option>
                  <option value="UMUM">Umum Saja</option>
                </select>
              </div>
            </div>

            {/* Date Range Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#414754] mb-1.5">Dari Tanggal</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full bg-[#f8f9fa] border border-[#c1c6d7] rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0059bb] outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#414754] mb-1.5">Sampai Tanggal</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full bg-[#f8f9fa] border border-[#c1c6d7] rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0059bb] outline-none font-medium"
                />
              </div>
            </div>

            {/* Live Filter Summary Card */}
            {(() => {
              const matched = getFilteredTransactions();
              const matchedRevenue = matched.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
              const matchedLunas = matched.filter(t => t.status === 'Lunas' || t.status === 'Selesai').reduce((sum, t) => sum + (t.totalAmount || 0), 0);
              return (
                <div className="p-4 bg-linear-to-r from-red-50 to-amber-50 border border-red-200/80 rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-[#800000]">
                      <span className="material-symbols-outlined text-base">analytics</span>
                      <span>Ringkasan Data Laporan ({getCategoryLabel(selectedCategoryFilter)}):</span>
                    </div>
                    <span className="bg-red-100 text-[#800000] px-2.5 py-0.5 rounded-full font-bold text-[11px]">
                      {matched.length} Transaksi Ditemukan
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="bg-white/80 p-2.5 rounded-lg border border-red-100">
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Total Omset Data Filter</p>
                      <p className="text-sm font-extrabold font-mono text-[#800000]">{formatRupiah(matchedRevenue)}</p>
                    </div>
                    <div className="bg-white/80 p-2.5 rounded-lg border border-emerald-100">
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Total Lunas / Selesai</p>
                      <p className="text-sm font-extrabold font-mono text-emerald-700">{formatRupiah(matchedLunas)}</p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {reportNotification && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-fadeIn">
                <span className="material-symbols-outlined text-base">check_circle</span>
                <span>{reportNotification}</span>
              </div>
            )}

            {/* Download Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={handleDownloadPdf}
                className="bg-[#800000] hover:bg-[#600000] text-white py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-98"
              >
                <span className="material-symbols-outlined text-xl">picture_as_pdf</span>
                <span>Download PDF ({getCategoryLabel(selectedCategoryFilter)})</span>
              </button>

              <button
                onClick={handleDownloadExcel}
                className="bg-white border border-gray-300 text-gray-800 hover:bg-gray-50 py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer active:scale-98"
              >
                <span className="material-symbols-outlined text-xl text-emerald-600">table_view</span>
                <span>Download Excel/CSV ({getCategoryLabel(selectedCategoryFilter)})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Rounding Configuration */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#e1e3e4] p-6 rounded-2xl shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#0059bb]">calculate</span>
                <h3 className="font-bold text-base text-[#191c1d]">Pengaturan Pembulatan</h3>
              </div>
              <button
                type="button"
                onClick={() => setRoundingEnabled(!roundingEnabled)}
                className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out cursor-pointer ${
                  roundingEnabled ? 'bg-[#0059bb]' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                    roundingEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-[#414754] leading-relaxed">
              Atur bagaimana total harga transaksi dibulatkan ke atas untuk kemudahan pembayaran pelanggan.
            </p>

            <div className="space-y-3 pt-2">
              <label
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  selectedRounding === 'off' || !roundingEnabled
                    ? 'border-[#0059bb] bg-blue-50/40 shadow-2xs'
                    : 'border-[#e1e3e4] hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="roundingOption"
                  value="off"
                  checked={selectedRounding === 'off' || !roundingEnabled}
                  onChange={() => {
                    setSelectedRounding('off');
                    setRoundingEnabled(false);
                  }}
                  className="mt-1 text-[#0059bb] focus:ring-[#0059bb]"
                />
                <div>
                  <p className="text-sm font-bold text-[#191c1d]">Tanpa Pembulatan (Off)</p>
                  <p className="text-xs text-gray-500">Nominal persis sesuai hasil perkalian luas</p>
                </div>
              </label>

              <label
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  roundingEnabled && selectedRounding === '100'
                    ? 'border-[#0059bb] bg-blue-50/40 shadow-2xs'
                    : 'border-[#e1e3e4] hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="roundingOption"
                  value="100"
                  checked={roundingEnabled && selectedRounding === '100'}
                  onChange={() => {
                    setSelectedRounding('100');
                    setRoundingEnabled(true);
                  }}
                  className="mt-1 text-[#0059bb] focus:ring-[#0059bb]"
                />
                <div>
                  <p className="text-sm font-bold text-[#191c1d]">Bulatkan ke Ratusan (+100)</p>
                  <p className="text-xs text-gray-500">Contoh: Rp 127.350 → Rp 127.400</p>
                </div>
              </label>

              <label
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  roundingEnabled && selectedRounding === '1000'
                    ? 'border-[#0059bb] bg-blue-50/40 shadow-2xs'
                    : 'border-[#e1e3e4] hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="roundingOption"
                  value="1000"
                  checked={roundingEnabled && selectedRounding === '1000'}
                  onChange={() => {
                    setSelectedRounding('1000');
                    setRoundingEnabled(true);
                  }}
                  className="mt-1 text-[#0059bb] focus:ring-[#0059bb]"
                />
                <div>
                  <p className="text-sm font-bold text-[#191c1d]">Bulatkan ke Ribuan (+1.000)</p>
                  <p className="text-xs text-gray-500">Contoh: Rp 127.350 → Rp 128.000</p>
                </div>
              </label>

              <label
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  roundingEnabled && selectedRounding === '10000'
                    ? 'border-[#0059bb] bg-blue-50/40 shadow-2xs'
                    : 'border-[#e1e3e4] hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="roundingOption"
                  value="10000"
                  checked={roundingEnabled && selectedRounding === '10000'}
                  onChange={() => {
                    setSelectedRounding('10000');
                    setRoundingEnabled(true);
                  }}
                  className="mt-1 text-[#0059bb] focus:ring-[#0059bb]"
                />
                <div>
                  <p className="text-sm font-bold text-[#191c1d]">Bulatkan ke Puluh Ribuan (+10.000)</p>
                  <p className="text-xs text-gray-500">Contoh: Rp 127.350 → Rp 130.000</p>
                </div>
              </label>
            </div>

            {savedSuccessMessage && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2 border border-emerald-200 animate-fadeIn">
                <span className="material-symbols-outlined text-base">check_circle</span>
                <span>Konfigurasi pembulatan berhasil disimpan!</span>
              </div>
            )}

            <button
              onClick={handleSaveConfig}
              className="w-full bg-[#800000] hover:bg-[#600000] text-white py-3.5 rounded-xl font-bold text-sm shadow-md active:scale-98 transition-all cursor-pointer"
            >
              Simpan Konfigurasi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
