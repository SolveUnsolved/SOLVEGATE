import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { formatTime } from '@/lib/utils';
import { CheckCircle2, XCircle, UserX, Plus, X } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function MissingIdApprovals() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/missing-id', fetcher, { refreshInterval: 3000 });

  // Create Request Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reqEmployeeCode, setReqEmployeeCode] = useState('E1027');
  const [reqReason, setReqReason] = useState('Forgotten');
  const [reqGateName, setReqGateName] = useState('Main Gate');

  const handleAction = async (requestId: string, action: 'APPROVE' | 'REJECT') => {
    try {
      const res = await fetch('/api/missing-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, action }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to update request');
        return;
      }

      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error responding to Missing ID request');
    }
  };

  const handleCreateRequest = async () => {
    if (!reqEmployeeCode.trim()) {
      showToast('Employee Code is required');
      return;
    }

    try {
      const res = await fetch('/api/missing-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CREATE',
          employeeCode: reqEmployeeCode,
          reason: reqReason,
          gateName: reqGateName,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to submit request');
        return;
      }

      showToast(json.message);
      setShowCreateModal(false);
      mutate();
    } catch (err) {
      showToast('Error creating Missing ID request');
    }
  };

  return (
    <Shell title="Missing ID Card Approvals">
      <div className="panel shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <UserX className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Missing ID Card Approval Inbox</h2>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="btn text-xs bg-[#0f2537] hover:bg-slate-800 font-bold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Raise Missing ID Request</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Employee Code & Name</th>
                <th>Department</th>
                <th>Reason</th>
                <th>Gate / Shift</th>
                <th>Requested Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">
                    Loading missing ID requests...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-emerald-700 font-bold">
                    <div className="flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>No pending missing ID approvals in inbox.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((req: any) => (
                  <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="font-bold text-slate-900 font-mono text-xs">{req.requestId}</td>
                    <td className="font-semibold text-slate-900">{req.employeeCode} - {req.employeeName}</td>
                    <td className="text-slate-600">{req.department}</td>
                    <td className="text-slate-800">{req.reason}</td>
                    <td className="text-slate-600">{req.gateName}</td>
                    <td className="text-slate-700 font-medium">{formatTime(req.requestedTime)}</td>
                    <td>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        req.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : req.status === 'REJECTED'
                          ? 'bg-red-50 text-red-800 border-red-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {req.status}
                      </span>
                    </td>
                    <td>
                      {req.status === 'PENDING' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAction(req.id, 'APPROVE')}
                            className="btn text-xs px-3 py-1 flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 font-bold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() => handleAction(req.id, 'REJECT')}
                            className="btn warn text-xs px-3 py-1 flex items-center gap-1 font-bold"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 italic">Responded by {req.approverName}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Raise Missing ID Request Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">Raise Gate Missing ID Request</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="formrow">
                <label className="font-bold text-slate-700">Employee ID / Code *</label>
                <input
                  type="text"
                  value={reqEmployeeCode}
                  onChange={(e) => setReqEmployeeCode(e.target.value)}
                  placeholder="e.g. E1027"
                  className="font-bold rounded-lg"
                />
              </div>

              <div className="formrow">
                <label className="font-bold text-slate-700">Reason</label>
                <select
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  className="font-semibold rounded-lg"
                >
                  <option>Forgotten</option>
                  <option>Lost</option>
                  <option>Damaged</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="formrow">
                <label className="font-bold text-slate-700">Gate Location</label>
                <select
                  value={reqGateName}
                  onChange={(e) => setReqGateName(e.target.value)}
                  className="font-semibold rounded-lg"
                >
                  <option>Main Gate</option>
                  <option>Gate 2</option>
                  <option>Site 2 Main Gate</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t mt-4">
                <button onClick={() => setShowCreateModal(false)} className="btn alt font-bold border-slate-300">
                  Cancel
                </button>
                <button onClick={handleCreateRequest} className="btn font-bold bg-[#0f2537] hover:bg-slate-800">
                  Submit Gate Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
