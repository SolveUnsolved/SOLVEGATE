import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { formatTime } from '@/lib/utils';
import { ShieldAlert, CheckCircle2, Check, FileCheck, X } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function ExceptionsQueue() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/exceptions', fetcher, { refreshInterval: 4000 });

  const [selectedException, setSelectedException] = useState<any>(null);
  const [justification, setJustification] = useState('Authorized extension due to official assignment overrun');

  const handleAcknowledge = async (exId: string) => {
    try {
      const res = await fetch('/api/exceptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exceptionId: exId, action: 'ACKNOWLEDGE' }),
      });
      const json = await res.json();
      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error acknowledging exception');
    }
  };

  const handleResolve = async () => {
    if (!selectedException) return;
    try {
      const res = await fetch('/api/exceptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exceptionId: selectedException.id,
          action: 'RESOLVE',
          justification,
        }),
      });
      const json = await res.json();
      showToast(json.message);
      setSelectedException(null);
      mutate();
    } catch (err) {
      showToast('Error resolving exception');
    }
  };

  return (
    <Shell title="Exceptions Queue">
      {/* Metric Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        <div className="card border-l-4 border-l-blue-600 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Open Exceptions</div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.openCount ?? 0}</div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">Requiring supervisor action</div>
        </div>
        <div className="card border-l-4 border-l-red-600 bg-red-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">High Severity</div>
          <div className="text-3xl font-black text-red-700 mt-1">{data?.highCount ?? 0}</div>
          <div className="text-[11px] text-red-600 font-medium mt-1">Immediate SLA breach</div>
        </div>
        <div className="card border-l-4 border-l-amber-500 bg-amber-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Technical Issues</div>
          <div className="text-3xl font-black text-amber-900 mt-1">{data?.technicalCount ?? 2}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">Hardware / punch errors</div>
        </div>
        <div className="card border-l-4 border-l-slate-400 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Awaiting Review</div>
          <div className="text-3xl font-black text-slate-800 mt-1">{data?.awaitingCount ?? 4}</div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Pending HR sign-off</div>
        </div>
      </div>

      <div className="panel shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Active Exception Queue</h2>
          </div>
          <span className="text-xs text-slate-500 font-semibold">Real-time SLA monitoring active</span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Exception ID</th>
                <th>Person Detail</th>
                <th>Exception Description</th>
                <th>Site</th>
                <th>Raised Time</th>
                <th>Elapsed SLA</th>
                <th>Severity Status</th>
                <th>Action Controls</th>
              </tr>
            </thead>
            <tbody>
              {!data?.exceptions ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    Loading exception queue...
                  </td>
                </tr>
              ) : data.exceptions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-emerald-700 font-bold">
                    <div className="flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Zero open exceptions detected. All clear.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                data.exceptions.map((ex: any) => (
                  <tr key={ex.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="font-bold text-slate-900 font-mono text-xs">{ex.id}</td>
                    <td className="font-semibold text-slate-900">{ex.personCode} - {ex.personName}</td>
                    <td className="text-slate-800">{ex.exceptionType}</td>
                    <td className="text-slate-600">{ex.site}</td>
                    <td className="text-slate-700 font-medium">{formatTime(ex.raisedTime)}</td>
                    <td className="font-bold text-slate-900">{ex.elapsedMins} min</td>
                    <td>
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${
                        ex.severity === 'RED' ? 'bg-red-50 text-red-800 border-red-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {ex.severity === 'RED' ? 'HIGH SEVERITY' : 'MEDIUM SEVERITY'}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAcknowledge(ex.id)}
                          className="btn alt text-xs px-2.5 py-1 font-bold border-slate-300 hover:bg-slate-100"
                        >
                          <Check className="w-3.5 h-3.5 text-blue-600" />
                          <span>Ack</span>
                        </button>
                        <button
                          onClick={() => setSelectedException(ex)}
                          className="btn text-xs px-2.5 py-1 bg-[#0f2537] hover:bg-slate-800 font-bold"
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>Resolve</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Exception Resolution Modal */}
      {selectedException && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                Resolve SLA Exception: {selectedException.id}
              </h3>
              <button onClick={() => setSelectedException(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 text-xs space-y-1">
              <div className="font-bold text-slate-900">{selectedException.personCode} - {selectedException.personName}</div>
              <div className="text-slate-600">Type: <b>{selectedException.exceptionType}</b> • Elapsed: <b>{selectedException.elapsedMins} mins</b></div>
            </div>

            <div className="formrow text-xs">
              <label className="font-bold text-slate-700">Supervisor Justification / Notes *</label>
              <textarea
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                placeholder="Enter audit justification for clearing SLA overrun"
                className="rounded-lg text-xs"
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t mt-4 text-xs">
              <button onClick={() => setSelectedException(null)} className="btn alt font-bold border-slate-300">
                Cancel
              </button>
              <button onClick={handleResolve} className="btn font-bold bg-[#0f2537] hover:bg-slate-800">
                Confirm Resolution
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
