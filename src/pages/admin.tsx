import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { Settings, Shield, MapPin, Users, History, Save, Trash2, Power, Ban, AlertCircle } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function Administration() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/admin', fetcher);

  // Policy SLA State
  const [intersiteGreen, setIntersiteGreen] = useState('15');
  const [intersiteAmber, setIntersiteAmber] = useState('25');
  const [lunchCompliant, setLunchCompliant] = useState('45');
  const [lunchWarning, setLunchWarning] = useState('60');
  const [visitorMaxStay, setVisitorMaxStay] = useState('180');
  const [bacFitLimit, setBacFitLimit] = useState('10');
  const [bacUnfitLimit, setBacUnfitLimit] = useState('20');

  const handleSavePolicy = async () => {
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SAVE_SLA_POLICY_CONFIG',
          details: `Inter-site: ${intersiteGreen}/${intersiteAmber}m, Lunch: ${lunchCompliant}/${lunchWarning}m, Visitor Max: ${visitorMaxStay}m, BAC Fit: ${bacFitLimit}mg`,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to save settings');
        return;
      }

      showToast(json.message || 'SLA Threshold Policies saved successfully!');
    } catch (err) {
      showToast('Error saving administration settings');
    }
  };

  const handleUpdateGateStatus = async (gateId: string, status: string) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UPDATE_GATE_STATUS', gateId, status }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to update gate status');
        return;
      }
      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error updating gate status');
    }
  };

  const handleRemoveGate = async (gateId: string, gateName: string) => {
    if (!confirm(`Are you sure you want to remove gate '${gateName}'? If it has active movement/audit records, it will be marked as Permanently Closed.`)) {
      return;
    }
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DELETE_GATE', gateId }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to remove gate');
        return;
      }
      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error removing gate');
    }
  };

  return (
    <Shell title="Administration & SLA Policy Settings">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SLA & Movement Policy Thresholds */}
        <div className="panel shadow-sm">
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-200">
            <Settings className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Configurable SLA Movement Thresholds</h2>
          </div>

          <div className="space-y-4 text-xs">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="font-extrabold text-slate-900 block mb-1.5">1. Inter-Site Transfer SLA Limits</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 font-bold block mb-1">Green Limit (mins)</span>
                  <input
                    type="number"
                    value={intersiteGreen}
                    onChange={(e) => setIntersiteGreen(e.target.value)}
                    className="font-bold text-xs w-full rounded-lg"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-bold block mb-1">Amber Limit (mins)</span>
                  <input
                    type="number"
                    value={intersiteAmber}
                    onChange={(e) => setIntersiteAmber(e.target.value)}
                    className="font-bold text-xs w-full rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="font-extrabold text-slate-900 block mb-1.5">2. Lunch Duration SLA Limits</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 font-bold block mb-1">Compliant (mins)</span>
                  <input
                    type="number"
                    value={lunchCompliant}
                    onChange={(e) => setLunchCompliant(e.target.value)}
                    className="font-bold text-xs w-full rounded-lg"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-bold block mb-1">Warning Limit (mins)</span>
                  <input
                    type="number"
                    value={lunchWarning}
                    onChange={(e) => setLunchWarning(e.target.value)}
                    className="font-bold text-xs w-full rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="font-extrabold text-slate-900 block mb-1.5">3. Visitor Max Stay Limit</label>
              <div>
                <span className="text-[11px] text-slate-500 font-bold block mb-1">Max Allowed Stay (mins)</span>
                <input
                  type="number"
                  value={visitorMaxStay}
                  onChange={(e) => setVisitorMaxStay(e.target.value)}
                  className="font-bold text-xs w-full rounded-lg"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="font-extrabold text-slate-900 block mb-1.5">4. BAC Alcohol Check Policy</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-500 font-bold block mb-1">Fit Threshold (mg)</span>
                  <input
                    type="number"
                    value={bacFitLimit}
                    onChange={(e) => setBacFitLimit(e.target.value)}
                    className="font-bold text-xs w-full rounded-lg"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-bold block mb-1">Unfit Threshold (mg)</span>
                  <input
                    type="number"
                    value={bacUnfitLimit}
                    onChange={(e) => setBacUnfitLimit(e.target.value)}
                    className="font-bold text-xs w-full rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button onClick={handleSavePolicy} className="btn w-full justify-center text-xs font-extrabold py-2.5 bg-[#0f2537] hover:bg-slate-800 shadow-sm">
                <Save className="w-3.5 h-3.5" />
                <span>Save Configured SLA Policies</span>
              </button>
            </div>
          </div>
        </div>

        {/* Configured Sites & Gates Interactive Panel */}
        <div className="panel shadow-sm">
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-200">
            <MapPin className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Configured Sites & Gate Control Nodes</h2>
          </div>

          {/* Sites Configuration Table with Active/Inactive Toggles */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 mb-4">
            <table>
              <thead>
                <tr>
                  <th>Site Name</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!data?.sites ? (
                  <tr>
                    <td colSpan={4} className="text-center py-4 text-slate-400">Loading sites...</td>
                  </tr>
                ) : (
                  data.sites.map((s: any) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="font-bold text-slate-900">{s.name}</td>
                      <td className="font-bold font-mono text-xs">{s.code}</td>
                      <td>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${s.isActive ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {s.isActive ? 'Active Site' : 'Inactive / Expansion'}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={async () => {
                            const res = await fetch('/api/admin', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'TOGGLE_SITE',
                                siteId: s.id,
                                isActive: !s.isActive,
                              }),
                            });
                            const json = await res.json();
                            showToast(json.message);
                            mutate();
                          }}
                          className={`btn text-[11px] px-2.5 py-1 ${s.isActive ? 'alt text-red-600 border-red-200 hover:bg-red-50' : 'text-emerald-700 border-emerald-300'}`}
                        >
                          {s.isActive ? 'Deactivate Site' : 'Activate Site'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Configured Gates Breakdown per Site */}
          <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2.5">
            Physical Gate Control Nodes & Closure Controls
          </h3>
          <div className="space-y-3 mb-4">
            {data?.sites?.map((s: any) => (
              <div key={s.id} className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div className="font-extrabold text-slate-900 mb-2 flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <span>{s.name} ({s.code})</span>
                  <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-bold">
                    {s.gates?.length || 0} Gates Configured
                  </span>
                </div>
                {!s.gates || s.gates.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">No gates created for this site.</p>
                ) : (
                  <div className="space-y-2">
                    {s.gates.map((g: any) => {
                      const currentStatus = g.status || 'ACTIVE';
                      return (
                        <div key={g.id} className="bg-white p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-extrabold text-slate-900">{g.name}</span>
                            <span className="text-[10px] font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">{g.code}</span>

                            {currentStatus === 'ACTIVE' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                Active Gate
                              </span>
                            )}
                            {currentStatus === 'TEMPORARILY_CLOSED' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
                                Temp Closed
                              </span>
                            )}
                            {currentStatus === 'PERMANENTLY_CLOSED' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-800 border border-rose-200">
                                Perm Closed
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 self-end sm:self-auto">
                            <select
                              value={currentStatus}
                              onChange={(e) => handleUpdateGateStatus(g.id, e.target.value)}
                              className="text-[11px] font-bold py-1 px-2 rounded-md border border-slate-300 bg-slate-50 text-slate-700 cursor-pointer"
                            >
                              <option value="ACTIVE">Active (Open)</option>
                              <option value="TEMPORARILY_CLOSED">Disable (Temp Closed)</option>
                              <option value="PERMANENTLY_CLOSED">Permanently Closed</option>
                            </select>

                            <button
                              onClick={() => handleRemoveGate(g.id, g.name)}
                              className="btn alt text-red-600 border-red-200 text-[10px] px-2 py-1 hover:bg-red-50"
                              title="Remove gate node"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Add New Gate Form */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
            <h4 className="font-extrabold text-slate-900 mb-2 flex items-center gap-1">
              <span>+ Add New Physical Gate Control Node</span>
            </h4>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const siteId = (form.elements.namedItem('siteId') as HTMLSelectElement).value;
                const gateCode = (form.elements.namedItem('gateCode') as HTMLInputElement).value;
                const gateName = (form.elements.namedItem('gateName') as HTMLInputElement).value;

                if (!siteId || !gateCode || !gateName) {
                  showToast('Please fill all gate details');
                  return;
                }

                const res = await fetch('/api/admin', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'ADD_GATE', siteId, gateCode, gateName }),
                });

                const json = await res.json();
                if (!res.ok) {
                  showToast(json.error || 'Failed to add gate');
                  return;
                }

                showToast(json.message);
                form.reset();
                mutate();
              }}
              className="space-y-2.5"
            >
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">Select Site</span>
                  <select name="siteId" className="text-xs font-semibold w-full rounded-lg">
                    {data?.sites?.map((s: any) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">Gate Code</span>
                  <input name="gateCode" type="text" placeholder="e.g. S1-G3" className="text-xs font-bold w-full rounded-lg" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">Gate Name</span>
                  <input name="gateName" type="text" placeholder="e.g. Site 1 - Gate 3" className="text-xs font-bold w-full rounded-lg" />
                </div>
              </div>
              <button type="submit" className="btn text-xs py-2 px-4 font-extrabold w-full justify-center bg-blue-600 hover:bg-blue-700">
                <span>Add Gate Control Point</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Audit Log Inspection Panel */}
      <div className="panel shadow-sm mt-6">
        <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-200">
          <History className="w-5 h-5 text-blue-600" />
          <h2 className="text-base font-extrabold text-slate-900">System Audit Trail Inspector</h2>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Details</th>
                <th>User</th>
              </tr>
            </thead>
            <tbody>
              {!data?.auditLogs ? (
                <tr>
                  <td colSpan={5} className="text-center py-4 text-slate-400">Loading audit logs...</td>
                </tr>
              ) : (
                data.auditLogs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors text-xs">
                    <td className="text-slate-500 font-mono text-[11px]">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="font-bold text-slate-900">{log.action}</td>
                    <td className="font-semibold text-slate-700">{log.entity}</td>
                    <td className="text-slate-700">{log.details}</td>
                    <td className="font-bold text-slate-900">{log.user || 'System'}</td>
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
