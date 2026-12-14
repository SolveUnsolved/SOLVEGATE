import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { ShieldCheck, Plus, Check, X, Search, ShieldAlert, UserCheck } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function GreenPassModule() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/green-pass', fetcher);

  const [showEnableModal, setShowEnableModal] = useState(false);
  const [employeeCode, setEmployeeCode] = useState('E1027');
  const [businessReason, setBusinessReason] = useState('Frequent official multi-site travel');
  const [validUntil, setValidUntil] = useState('2026-12-31');

  const handleTogglePass = async (code: string, enable: boolean) => {
    try {
      const res = await fetch('/api/green-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeCode: code,
          isEnabled: enable,
          businessReason,
          validUntil,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to update green pass');
        return;
      }

      showToast(json.message);
      setShowEnableModal(false);
      mutate();
    } catch (err) {
      showToast('Error updating Green Pass');
    }
  };

  return (
    <Shell title="Green Pass Management">
      {/* Metric Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        <div className="card border-l-4 border-l-emerald-600 bg-emerald-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Green Passes</div>
          <div className="text-3xl font-black text-emerald-800 mt-1">{data?.activeCount ?? 125}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">Pre-cleared movement authorized</div>
        </div>
        <div className="card border-l-4 border-l-amber-500 bg-amber-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending Approval</div>
          <div className="text-3xl font-black text-amber-900 mt-1">{data?.pendingCount ?? 8}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">Awaiting HR sign-off</div>
        </div>
        <div className="card border-l-4 border-l-blue-600 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Expiring Soon</div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.expiringCount ?? 14}</div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Expiring within 30 days</div>
        </div>
        <div className="card border-l-4 border-l-red-600 bg-red-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Suspended</div>
          <div className="text-3xl font-black text-red-700 mt-1">{data?.suspendedCount ?? 3}</div>
          <div className="text-[11px] text-red-600 font-medium mt-1">Temporarily revoked</div>
        </div>
      </div>

      {/* Main Panel */}
      <div className="panel shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Green Pass Directory Holders</h2>
          </div>
          <button onClick={() => setShowEnableModal(true)} className="btn text-xs bg-emerald-600 hover:bg-emerald-700 font-bold shadow-xs">
            <Plus className="w-3.5 h-3.5" />
            <span>Enable New Green Pass</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Pass ID</th>
                <th>Employee Code & Name</th>
                <th>Department</th>
                <th>Authorized Sites</th>
                <th>Valid Until</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!data?.greenPasses ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    Loading green pass list...
                  </td>
                </tr>
              ) : (
                data.greenPasses.map((gp: any) => (
                  <tr key={gp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="font-bold text-slate-900 font-mono text-xs">{gp.passId}</td>
                    <td className="font-semibold text-slate-900">{gp.employeeCode} - {gp.employeeName}</td>
                    <td className="text-slate-600">{gp.department}</td>
                    <td className="text-slate-600">{gp.authorizedSites}</td>
                    <td className="text-slate-800 font-medium">{new Date(gp.validUntil).toLocaleDateString()}</td>
                    <td>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        gp.isEnabled ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-800 border-red-200'
                      }`}>
                        {gp.isEnabled ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      {gp.isEnabled ? (
                        <button
                          onClick={() => handleTogglePass(gp.employeeCode, false)}
                          className="btn danger text-xs px-2.5 py-1"
                        >
                          Disable Pass
                        </button>
                      ) : (
                        <button
                          onClick={() => handleTogglePass(gp.employeeCode, true)}
                          className="btn text-xs px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700"
                        >
                          Enable Pass
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enable Green Pass Modal */}
      {showEnableModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">Enable Green Pass Authorization</h3>
              <button onClick={() => setShowEnableModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="scope-note text-xs">
              Supervisors can enable or disable Green Pass flags for reportees with valid reason and expiration date. Recorded in system audit trail.
            </div>

            <div className="space-y-3">
              <div className="formrow">
                <label className="font-bold text-xs text-slate-700">Employee ID</label>
                <input
                  type="text"
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  placeholder="e.g. E1027"
                  className="font-bold text-xs"
                />
              </div>

              <div className="formrow">
                <label className="font-bold text-xs text-slate-700">Business Reason</label>
                <input
                  type="text"
                  value={businessReason}
                  onChange={(e) => setBusinessReason(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="formrow">
                <label className="font-bold text-xs text-slate-700">Valid Until</label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t mt-4">
                <button onClick={() => setShowEnableModal(false)} className="btn alt text-xs font-bold border-slate-300">
                  Cancel
                </button>
                <button onClick={() => handleTogglePass(employeeCode, true)} className="btn text-xs font-bold bg-emerald-600 hover:bg-emerald-700">
                  Enable Green Pass
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
