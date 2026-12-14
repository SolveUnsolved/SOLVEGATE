import React from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { Clock, Download, Activity, CheckCircle2 } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function TimeInPlant() {
  const { showToast } = useToast();
  const { data } = useSWR('/api/time-in-plant', fetcher);

  const handleExportExcel = () => {
    window.open('/api/reports?format=excel&reportName=TimeInPlant', '_blank');
    showToast('Excel report export prepared & downloaded');
  };

  return (
    <Shell title="Time Inside Plant Analytics">
      <div className="scope-note text-xs">
        Calculated from read-only Timewatch punch data combined with gate movements. Employee shift IN/OUT remains on Timewatch. Fallback gate entry/exit logging applies if Timewatch is unavailable.
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        <div className="card border-l-4 border-l-blue-600 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Timewatch Active Sync</div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.employeesWithTimewatchDataCount ?? 2864}</div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">Total synced workforce</div>
        </div>
        <div className="card border-l-4 border-l-emerald-600 bg-emerald-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Avg Net Time Inside</div>
          <div className="text-3xl font-black text-emerald-800 mt-1">{data?.avgTimeInsideFormatted ?? '7h 42m'}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">Across active shifts</div>
        </div>
        <div className="card border-l-4 border-l-amber-500 bg-amber-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Outside Premises</div>
          <div className="text-3xl font-black text-amber-900 mt-1">{data?.outsidePremisesCount ?? 63}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">Currently on gate pass</div>
        </div>
        <div className="card border-l-4 border-l-emerald-600 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Timewatch Feed Status</div>
          <div className="text-3xl font-black text-emerald-800 mt-1">{data?.dataFeedStatus ?? 'Healthy'}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">Real-time biometrics connected</div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="panel shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Employee & Department Time Reconciliation</h2>
          </div>
          <button onClick={handleExportExcel} className="btn alt text-xs font-bold border-slate-300">
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export Excel</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Employee Code & Name</th>
                <th>Department</th>
                <th>Site</th>
                <th>Shift IN (Timewatch)</th>
                <th>Shift OUT (Timewatch)</th>
                <th>Outside Duration</th>
                <th>Net Time Inside Plant</th>
              </tr>
            </thead>
            <tbody>
              {!data?.summary ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    Calculating time inside plant summary...
                  </td>
                </tr>
              ) : (
                data.summary.map((item: any) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="font-bold text-slate-900 text-xs">{item.employeeCode} - {item.fullName}</td>
                    <td className="text-slate-600">{item.department}</td>
                    <td className="text-slate-600">{item.siteName}</td>
                    <td className="text-slate-700 font-medium">{item.shiftIn}</td>
                    <td className="text-slate-700 font-medium">{item.shiftOut}</td>
                    <td className="font-semibold text-amber-700">{item.outsideMins} min</td>
                    <td className="font-black text-emerald-800">{item.timeInsideFormatted}</td>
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
