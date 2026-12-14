import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { FileText, Download, FileSpreadsheet, BarChart3, Calendar } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function StandardReports() {
  const { showToast } = useToast();
  const { data } = useSWR('/api/reports', fetcher);

  const [frequency, setFrequency] = useState('Daily');
  const [reportDate, setReportDate] = useState('2026-11-28');

  const handleDownloadExcel = (reportName: string) => {
    window.open(`/api/reports?format=excel&reportName=${encodeURIComponent(reportName)}`, '_blank');
    showToast(`Excel report prepared & downloaded for ${reportName}`);
  };

  const handleDownloadPdf = (reportName: string) => {
    window.open(`/api/reports?format=pdf&reportName=${encodeURIComponent(reportName)}`, '_blank');
    showToast(`PDF printable report opened for ${reportName}`);
  };

  return (
    <Shell title="Standard Reports Catalog">
      <div className="scope-note text-xs">
        Standard compliance and management reports; each available on demand by daily or monthly selection in PDF and Excel formats.
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap gap-3 mb-5 items-center justify-between bg-white p-4 border border-slate-200 rounded-xl shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>Frequency:</span>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option>Daily</option>
              <option>Monthly</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <span>Report Date:</span>
            <input
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <span>Scope:</span>
            <select className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-blue-500 cursor-pointer">
              <option>All Sites</option>
              <option>Site 1</option>
              <option>Site 2</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-semibold">
          9 Standard Reports Available
        </div>
      </div>

      {/* Reports Table */}
      <div className="panel shadow-sm">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-200">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-extrabold text-slate-900">Standard Reports Catalog</h2>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Report Title</th>
                <th>Coverage Scope</th>
                <th>PDF Export</th>
                <th>Excel Export</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-400">
                    Loading reports catalog...
                  </td>
                </tr>
              ) : (
                data.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="font-bold text-slate-400 font-mono text-xs">{r.id}</td>
                    <td className="font-extrabold text-slate-900">{r.name}</td>
                    <td className="text-slate-600 font-medium">{r.scope}</td>
                    <td>
                      <button onClick={() => handleDownloadPdf(r.name)} className="btn alt text-xs px-3 py-1 font-bold border-slate-300 hover:bg-slate-100">
                        <FileText className="w-3.5 h-3.5 text-red-600" />
                        <span>PDF</span>
                      </button>
                    </td>
                    <td>
                      <button onClick={() => handleDownloadExcel(r.name)} className="btn alt text-xs px-3 py-1 font-bold border-slate-300 hover:bg-slate-100">
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Excel</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}
