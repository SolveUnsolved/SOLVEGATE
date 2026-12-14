import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { FileCheck, CheckCircle2, AlertCircle, FileCheck2 } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function Regularization() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/regularization', fetcher);

  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [closureReason, setClosureReason] = useState('Worker forgotten return punch; verified with department supervisor');

  const handleCloseEntry = async () => {
    if (!selectedEntry) return;
    if (!closureReason.trim()) {
      showToast('Closure reason is required for audit trail');
      return;
    }

    try {
      const res = await fetch('/api/regularization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movementId: selectedEntry.id,
          closureReason,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to close entry');
        return;
      }

      showToast(json.message);
      setSelectedEntry(null);
      mutate();
    } catch (err) {
      showToast('Error closing open entry');
    }
  };

  return (
    <Shell title="HR Regularization & Entry Closure">
      <div className="scope-note text-xs">
        HR or department head closes forgotten entries with a mandatory logged reason. Creates an audited adjustment linked to original event.
      </div>

      <div className="panel shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Open Gate Entries Requiring Closure</h2>
          </div>
          <span className="text-xs text-slate-500 font-semibold">Audited adjustment log</span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Entry Code</th>
                <th>Employee Code & Name</th>
                <th>Department</th>
                <th>Movement Type</th>
                <th>OUT Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    Loading open entries...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-emerald-700 font-bold">
                    <div className="flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>All gate entries have been reconciled and closed.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((m: any) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="font-bold text-slate-900 font-mono text-xs">{m.entryCode}</td>
                    <td className="font-semibold text-slate-900">{m.employeeCode} - {m.employeeName}</td>
                    <td className="text-slate-600">{m.department}</td>
                    <td className="text-slate-800">{m.movementType}</td>
                    <td className="text-slate-700 font-medium">{new Date(m.outTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    <td>
                      <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-bold">
                        Open Entry
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => setSelectedEntry(m)}
                        className="btn text-xs px-2.5 py-1 bg-blue-600 hover:bg-blue-700 font-bold"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>Close Entry</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Closure Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <h3 className="text-lg font-extrabold text-slate-900 mb-1">
              Close Forgotten Entry: {selectedEntry.entryCode}
            </h3>
            <p className="text-xs text-slate-600 mb-4 font-medium">
              Employee: <b>{selectedEntry.employeeName}</b> ({selectedEntry.employeeCode}) • {selectedEntry.department}
            </p>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Closure Justification</label>
              <textarea
                value={closureReason}
                onChange={(e) => setClosureReason(e.target.value)}
                placeholder="Enter mandatory closure reason for audit log"
                className="text-xs rounded-lg"
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 mt-4">
              <button onClick={() => setSelectedEntry(null)} className="btn alt text-xs font-bold border-slate-300">
                Cancel
              </button>
              <button onClick={handleCloseEntry} className="btn text-xs font-extrabold bg-[#0f2537] hover:bg-slate-800">
                Confirm Audited Closure
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
