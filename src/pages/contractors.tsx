import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { HardHat, LogIn, LogOut, AlertTriangle, X } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function ContractorManagement() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/contractors', fetcher);

  const [personCode, setPersonCode] = useState('CTR-2189');
  const [companyName, setCompanyName] = useState('ABC Industrial Services');
  const [customCompany, setCustomCompany] = useState('');
  const [isCustomCompany, setIsCustomCompany] = useState(false);
  const [bfclSponsor, setBfclSponsor] = useState('E1098');
  const [workArea, setWorkArea] = useState('Foundry-1');
  const [action, setAction] = useState<'IN' | 'OUT'>('IN');

  // Exit Modal State
  const [selectedContractor, setSelectedContractor] = useState<any>(null);
  const [isHelmetReturned, setIsHelmetReturned] = useState(true);
  const [isBadgeReturned, setIsBadgeReturned] = useState(true);
  const [exitRemarks, setExitRemarks] = useState('PPE cleared');

  const handleRecordContractor = async () => {
    const finalCompany = isCustomCompany ? customCompany.trim() : companyName.trim();
    if (!personCode.trim() || !workArea.trim() || !finalCompany) {
      showToast('Contractor person code, firm name, and work area are required');
      return;
    }

    try {
      const res = await fetch('/api/contractors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personCode, companyName: finalCompany, bfclSponsor, workArea, action }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to record contractor movement');
        return;
      }

      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error recording contractor movement');
    }
  };

  const handleConfirmExit = async () => {
    if (!selectedContractor) return;

    try {
      const res = await fetch('/api/contractors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'OUT',
          personCode: selectedContractor.personCode,
          workArea: selectedContractor.workArea,
          isHelmetReturned,
          isBadgeReturned,
          exitRemarks,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to record contractor exit');
        return;
      }

      showToast(json.message);
      setSelectedContractor(null);
      mutate();
    } catch (err) {
      showToast('Error recording contractor exit');
    }
  };

  return (
    <Shell title="Contractor Workforce Management">
      <div className="scope-note text-xs">
        Company & person register, entry/exit movements, work area assignment, BFCL sponsor tracking, and exit PPE clearance.
      </div>

      {/* Summary Metric Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        <div className="card border-l-4 border-l-emerald-600 bg-emerald-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Contractors Currently Inside</div>
          <div className="text-3xl font-black text-emerald-800 mt-1">{data?.contractorsInsideCount ?? 186}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">Active on plant floor</div>
        </div>
        <div className="card border-l-4 border-l-blue-600 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Registered Contractors</div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.activeContractorsCount ?? 428}</div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Total active Roster</div>
        </div>
        <div className="card border-l-4 border-l-amber-500 bg-amber-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Expiring Induction</div>
          <div className="text-3xl font-black text-amber-900 mt-1">12</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">Safety induction renewal required</div>
        </div>
        <div className="card border-l-4 border-l-red-600 bg-red-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Access Exceptions</div>
          <div className="text-3xl font-black text-red-700 mt-1">5</div>
          <div className="text-[11px] text-red-600 font-medium mt-1">Unmatched shift exit</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Entry / Exit Form */}
        <div className="panel shadow-sm">
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-200">
            <HardHat className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-extrabold text-slate-900">Contractor Movement Entry / Exit</h2>
          </div>

          <div className="space-y-4">
            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Contractor Person Code</label>
              <input
                type="text"
                value={personCode}
                onChange={(e) => setPersonCode(e.target.value)}
                placeholder="Search registered person ID"
                className="text-xs font-bold rounded-lg"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Contractor Firm</label>
              <select
                value={isCustomCompany ? 'OTHER' : companyName}
                onChange={(e) => {
                  if (e.target.value === 'OTHER') {
                    setIsCustomCompany(true);
                  } else {
                    setIsCustomCompany(false);
                    setCompanyName(e.target.value);
                  }
                }}
                className="text-xs font-semibold rounded-lg"
              >
                {data?.companies?.map((c: string) => (
                  <option key={c} value={c}>{c}</option>
                )) || <option value="ABC Industrial Services">ABC Industrial Services</option>}
                <option value="OTHER">+ Register New Contractor Firm...</option>
              </select>
            </div>

            {isCustomCompany && (
              <div className="formrow">
                <label className="font-bold text-xs text-slate-700">Enter New Firm Name *</label>
                <input
                  type="text"
                  value={customCompany}
                  onChange={(e) => setCustomCompany(e.target.value)}
                  placeholder="Type new contractor company name..."
                  className="text-xs font-bold rounded-lg"
                />
              </div>
            )}

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">BFCL Sponsor</label>
              <input
                type="text"
                value={bfclSponsor}
                onChange={(e) => setBfclSponsor(e.target.value)}
                placeholder="Search sponsor / department head"
                className="text-xs rounded-lg"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Assigned Work Area</label>
              <input
                type="text"
                value={workArea}
                onChange={(e) => setWorkArea(e.target.value)}
                placeholder="Enter work area"
                className="text-xs rounded-lg font-semibold"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Movement Direction</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as 'IN' | 'OUT')}
                className="text-xs font-extrabold text-slate-900 rounded-lg"
              >
                <option value="IN">IN - Gate Entry</option>
                <option value="OUT">OUT - Gate Exit</option>
              </select>
            </div>

            <div className="pt-2">
              <button onClick={handleRecordContractor} className="btn w-full justify-center bg-[#0f2537] hover:bg-slate-800 font-bold py-2.5 shadow-sm">
                <span>Record Contractor Movement</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Contractors Table */}
        <div className="panel shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900 mb-3 pb-3 border-b border-slate-200">Contractors Currently Inside Plant</h2>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table>
              <thead>
                <tr>
                  <th>Code & Name</th>
                  <th>Company</th>
                  <th>Work Area</th>
                  <th>Sponsor</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!data?.contractors ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400">
                      Loading contractor logs...
                    </td>
                  </tr>
                ) : data.contractors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400 font-medium">
                      No contractors currently inside.
                    </td>
                  </tr>
                ) : (
                  data.contractors.map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="font-bold text-slate-900 text-xs">{c.personCode} - {c.personName}</td>
                      <td className="text-slate-700 font-medium">{c.companyName}</td>
                      <td className="font-semibold text-slate-800">{c.workArea}</td>
                      <td className="text-slate-600">{c.bfclSponsor}</td>
                      <td>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          c.status === 'Inside' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {c.status}
                        </span>
                      </td>
                      <td>
                        {c.status === 'Inside' && (
                          <button
                            onClick={() => {
                              setSelectedContractor(c);
                              setIsHelmetReturned(true);
                              setIsBadgeReturned(true);
                            }}
                            className="btn alt text-xs px-2.5 py-1 border-slate-300 font-bold"
                          >
                            <LogOut className="w-3.5 h-3.5 text-amber-600" />
                            <span>Record Exit</span>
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
      </div>

      {/* Contractor Exit Clearance Pop-up Modal */}
      {selectedContractor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                Contractor Exit & PPE Return Clearance
              </h3>
              <button onClick={() => setSelectedContractor(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 mb-4 text-xs">
              <div className="font-extrabold text-sm text-slate-900">{selectedContractor.personCode} - {selectedContractor.personName}</div>
              <div className="text-slate-600 mt-0.5">Company: <b>{selectedContractor.companyName}</b> • Work Area: <b>{selectedContractor.workArea}</b></div>
            </div>

            <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">Equipment Return Verification</h4>

            <div className="space-y-2 mb-4">
              <label className="flex items-center gap-3 p-3 rounded-lg border bg-emerald-50/50 border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHelmetReturned}
                  onChange={(e) => setIsHelmetReturned(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-slate-800">
                  Safety Helmet Returned (Qty Issued: {selectedContractor.helmetQty || 1})
                </span>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg border bg-emerald-50/50 border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBadgeReturned}
                  onChange={(e) => setIsBadgeReturned(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-slate-800">
                  Contractor Badge Returned (Badge #: {selectedContractor.badgeNumber || 'B-02'})
                </span>
              </label>
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Exit Remarks</label>
              <input
                type="text"
                value={exitRemarks}
                onChange={(e) => setExitRemarks(e.target.value)}
                placeholder="Optional exit remarks"
                className="text-xs rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t mt-4">
              <button onClick={() => setSelectedContractor(null)} className="btn alt text-xs font-bold border-slate-300">
                Cancel
              </button>
              <button onClick={handleConfirmExit} className="btn text-xs font-extrabold shadow-sm bg-[#0f2537] hover:bg-slate-800">
                Confirm Exit & Save Clearance
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
