import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { Printer, FileBadge, CheckCircle2, QrCode, RefreshCw } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function EmployeePassModule() {
  const { showToast } = useToast();
  const { data: passLogs, mutate } = useSWR('/api/employee-pass', fetcher);

  const [employeeCode, setEmployeeCode] = useState('E1027');
  const [reason, setReason] = useState('Official Work');
  const [sourceSite, setSourceSite] = useState('Site 1');
  const [remark, setRemark] = useState('');
  const [issuedPass, setIssuedPass] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreatePass = async () => {
    if (!employeeCode.trim()) {
      showToast('Employee ID or Code is required');
      return;
    }

    if (reason === 'Other' && !remark.trim()) {
      showToast('Remark is mandatory for Other reason');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/employee-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeCode,
          reason,
          sourceSite,
          remark,
          operatorName: 'Gate Operator - Rahul Kumar',
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to generate pass');
        setIsSubmitting(false);
        return;
      }

      setIssuedPass(json.issuedPass);
      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error persisting Employee Out-Pass');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Shell title="Employee Out-Pass Generator">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Pass Generation Form */}
        <div className="panel shadow-sm">
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-200">
            <FileBadge className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Issue Employee Digital Out-Pass</h2>
          </div>

          <div className="scope-note text-xs">
            Generate official employee out-pass for gate clearance. Includes gate operator digital signature and database audit persistence.
          </div>

          <div className="space-y-4">
            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Employee ID / Code</label>
              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="Search employee ID"
                className="font-bold text-xs rounded-lg"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Out-Pass Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="text-xs font-semibold rounded-lg"
              >
                <option>Official Work</option>
                <option>Personal</option>
                <option>Medical</option>
                <option>Inter-site</option>
                <option>Other</option>
              </select>
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Source Site / Gate</label>
              <select
                value={sourceSite}
                onChange={(e) => setSourceSite(e.target.value)}
                className="text-xs font-semibold rounded-lg"
              >
                <option>Site 1</option>
                <option>Site 2</option>
              </select>
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Remark / Notes</label>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Required if reason is set to Other"
                className="text-xs rounded-lg"
                rows={2}
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Issuing Authority</label>
              <input value="Gate Operator - Rahul Kumar" disabled className="bg-slate-100 text-slate-600 text-xs rounded-lg font-semibold" />
            </div>

            <div className="pt-2">
              <button
                disabled={isSubmitting}
                onClick={handleCreatePass}
                className="btn w-full justify-center bg-[#0f2537] hover:bg-slate-800 font-bold py-2.5 shadow-sm"
              >
                <span>{isSubmitting ? 'Generating & Saving...' : 'Create & Generate Pass Ticket'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Printable Pass Template Preview */}
        <div className="panel shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900 mb-4 pb-2 border-b border-slate-200">Digital Ticket Preview</h2>

          {!issuedPass ? (
            <div className="text-center py-20 text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <FileBadge className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold">Fill details on the left and click "Generate Pass" to preview ticket.</p>
            </div>
          ) : (
            <div className="border-2 border-slate-900 rounded-2xl p-6 bg-white shadow-lg relative overflow-hidden">
              <div className="text-center border-b border-slate-200 pb-4 mb-4">
                <div className="text-xs font-black text-slate-500 uppercase tracking-widest">BIHAR FOUNDRY & CASTINGS LIMITED</div>
                <div className="text-base font-extrabold text-slate-900 mt-0.5">OFFICIAL EMPLOYEE OUT-PASS</div>
                <div className="inline-block mt-2 px-3 py-1 bg-blue-50 text-blue-900 font-mono font-bold text-xs rounded-full border border-blue-200">
                  {issuedPass.passNo}
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Employee:</span>
                  <span className="font-extrabold text-slate-900 font-mono">{issuedPass.employeeCode} - {issuedPass.employeeName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Department:</span>
                  <span className="font-bold text-slate-900">{issuedPass.department}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Authorized Reason:</span>
                  <span className="font-bold text-slate-900">{issuedPass.reason}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Gate / Facility:</span>
                  <span className="font-bold text-slate-900">{issuedPass.sourceSite}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Issued Timestamp:</span>
                  <span className="font-bold text-slate-900">{issuedPass.issueTime}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold">Issuing Operator:</span>
                  <span className="font-bold text-slate-900">{issuedPass.issuedBy}</span>
                </div>
                {issuedPass.remark && (
                  <div className="pt-2 text-slate-600 italic text-[11px]">
                    Remark: {issuedPass.remark}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-400 text-[11px] font-semibold">
                  <QrCode className="w-8 h-8 text-slate-700" />
                  <span>Valid for Gate Out Scan</span>
                </div>

                <button onClick={handlePrint} className="btn alt text-xs font-bold border-slate-300">
                  <Printer className="w-4 h-4 text-slate-700" />
                  <span>Print Ticket</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Persisted Employee Out-Pass Log History */}
      <div className="panel shadow-sm">
        <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FileBadge className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Persisted Out-Pass Log History</h2>
          </div>
          <button onClick={() => mutate()} className="btn alt text-xs font-bold border-slate-300">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Pass #</th>
                <th>Employee Code & Name</th>
                <th>Department</th>
                <th>Reason</th>
                <th>Facility</th>
                <th>Issued Timestamp</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {!passLogs ? (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-slate-400">Loading pass history...</td>
                </tr>
              ) : passLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-slate-400 font-medium">No employee out-passes issued yet.</td>
                </tr>
              ) : (
                passLogs.map((p: any) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors text-xs">
                    <td className="font-bold text-slate-900 font-mono">{p.passNo}</td>
                    <td className="font-semibold text-slate-900">{p.employeeCode} - {p.employeeName}</td>
                    <td className="text-slate-600">{p.department}</td>
                    <td className="font-semibold text-slate-800">{p.reason}</td>
                    <td className="text-slate-600">{p.sourceSite}</td>
                    <td className="text-slate-700 font-medium">{p.issueTime}</td>
                    <td>
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        {p.status}
                      </span>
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
