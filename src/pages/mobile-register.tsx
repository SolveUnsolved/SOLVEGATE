import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { Smartphone, Check, Send, RotateCcw, ShieldCheck, ArrowRight } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function MobilePhoneRegister() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/mobile-register', fetcher);

  const [employeeCode, setEmployeeCode] = useState('E1027');
  const [phoneDesc, setPhoneDesc] = useState('');
  const [reason, setReason] = useState('Restricted area policy');

  const handleSubmitAtGate = async () => {
    if (!employeeCode.trim() || !phoneDesc.trim()) {
      showToast('Employee Code and Phone Description are required');
      return;
    }

    try {
      const res = await fetch('/api/mobile-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeCode, phoneDesc, reason }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to submit phone');
        return;
      }

      showToast(json.message);
      setPhoneDesc('');
      mutate();
    } catch (err) {
      showToast('Error submitting phone');
    }
  };

  const handleConfirmHrReceipt = async (phoneId: string) => {
    try {
      const res = await fetch('/api/mobile-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CONFIRM_HR', phoneId }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to confirm receipt');
        return;
      }

      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error confirming HR receipt');
    }
  };

  const handleReturnPhoneToWorker = async (phoneId: string) => {
    try {
      const res = await fetch('/api/mobile-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RETURN_PHONE', phoneId, returnRemarks: 'Handed back upon gate exit' }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to return phone');
        return;
      }

      showToast(json.message);
      mutate();
    } catch (err) {
      showToast('Error returning phone');
    }
  };

  return (
    <Shell title="Mobile Phone Register & Handover">
      {/* 3-Stage Workflow Stepper */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs mb-5">
        <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
          Restricted Zone Mobile Custody Workflow
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-3 p-3 bg-blue-50/60 rounded-lg border border-blue-200">
            <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-black flex items-center justify-center shrink-0">1</div>
            <div>
              <div className="font-extrabold text-slate-900">Gate Deposit</div>
              <div className="text-[11px] text-slate-500 font-medium">Guard registers phone at gate</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-800 text-white font-black flex items-center justify-center shrink-0">2</div>
            <div>
              <div className="font-extrabold text-slate-900">HR Safe Storage</div>
              <div className="text-[11px] text-slate-500 font-medium">HR confirms receipt in locker</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-emerald-50/60 rounded-lg border border-emerald-200">
            <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center shrink-0">3</div>
            <div>
              <div className="font-extrabold text-slate-900">Exit Handover</div>
              <div className="text-[11px] text-slate-500 font-medium">Phone returned upon plant exit</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Panel: Submit Phone at Gate */}
        <div className="panel shadow-sm">
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-200">
            <Smartphone className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Submit Device at Gate</h2>
          </div>

          <div className="space-y-4">
            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Employee ID / Code</label>
              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="Search employee"
                className="font-bold text-xs rounded-lg"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Phone Model / IMEI</label>
              <input
                type="text"
                value={phoneDesc}
                onChange={(e) => setPhoneDesc(e.target.value)}
                placeholder="Brand / Model / IMEI serial"
                className="text-xs rounded-lg font-semibold"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Deposit Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="text-xs font-semibold rounded-lg"
              >
                <option>Restricted area policy</option>
                <option>Phone found with worker</option>
                <option>Security requirement</option>
                <option>Other</option>
              </select>
            </div>

            <div className="pt-2">
              <button onClick={handleSubmitAtGate} className="btn w-full justify-center bg-[#0f2537] hover:bg-slate-800 font-bold py-2.5 shadow-sm">
                <Send className="w-3.5 h-3.5" />
                <span>Submit to Custody Queue</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: Hand-over Queue */}
        <div className="panel shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900 mb-3 pb-3 border-b border-slate-200">Custody Queue & Return Tracker</h2>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table>
              <thead>
                <tr>
                  <th>Phone Detail</th>
                  <th>Employee</th>
                  <th>Reason</th>
                  <th>Custody Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!data ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400">
                      Loading phone records...
                    </td>
                  </tr>
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400 font-medium">
                      No phones currently in handover queue.
                    </td>
                  </tr>
                ) : (
                  data.map((p: any) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="font-bold text-slate-900 text-xs">{p.phoneDesc}</td>
                      <td className="font-semibold text-slate-800">{p.employeeCode} - {p.employeeName}</td>
                      <td className="text-slate-600">{p.reason}</td>
                      <td>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          p.returnedAt
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : p.hrConfirmed
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td>
                        {p.returnedAt ? (
                          <span className="text-xs text-slate-400 italic">Returned on exit</span>
                        ) : !p.hrConfirmed ? (
                          <button
                            onClick={() => handleConfirmHrReceipt(p.id)}
                            className="btn text-xs px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 font-bold"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>HR Confirm</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleReturnPhoneToWorker(p.id)}
                            className="btn alt text-xs px-2.5 py-1 border-slate-300 font-bold"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Return to Worker</span>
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
    </Shell>
  );
}
