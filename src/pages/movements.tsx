import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell, useAppState } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { formatDateTimeShort, formatTime } from '@/lib/utils';
import { Search, RefreshCw, Clock, Users, HardHat, UserCheck, Shield, LogOut, Calendar, Filter, X } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function ActiveMovements() {
  const { site } = useAppState();
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'EMPLOYEE' | 'VISITOR' | 'CONTRACTOR' | 'WARNING'>('ALL');

  // Date Filter State
  const [dateFilter, setDateFilter] = useState('all'); // 'today' | 'yesterday' | 'last7' | 'all' | 'custom'
  const [customDate, setCustomDate] = useState('2026-12-10');

  const queryUrl = `/api/movements?site=${encodeURIComponent(site)}&search=${encodeURIComponent(searchTerm)}&dateFilter=${dateFilter}&customDate=${customDate}`;
  const { data, mutate } = useSWR(queryUrl, fetcher, { refreshInterval: 4000 });

  // Quick Exit PPE Verification State
  const [selectedQuickExit, setSelectedQuickExit] = useState<any>(null);
  const [isHelmetReturned, setIsHelmetReturned] = useState(true);
  const [isBadgeReturned, setIsBadgeReturned] = useState(true);
  const [exitRemarks, setExitRemarks] = useState('PPE cleared');

  // Row Quick Actions
  const handleQuickAction = async (item: any) => {
    if (item.actionType === 'VISITOR_CHECKOUT' || item.actionType === 'CONTRACTOR_EXIT') {
      setSelectedQuickExit(item);
      setIsHelmetReturned(true);
      setIsBadgeReturned(true);
      setExitRemarks('PPE cleared');
      return;
    }
    if (item.actionType === 'CLOCK_RETURN') {
      window.location.href = `/kiosk?search=${encodeURIComponent(item.code)}`;
    }
  };

  const handleConfirmQuickExit = async () => {
    if (!selectedQuickExit) return;

    try {
      if (selectedQuickExit.actionType === 'VISITOR_CHECKOUT') {
        const res = await fetch('/api/visitors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'CHECK_OUT',
            passId: selectedQuickExit.id,
            isHelmetReturned,
            isBadgeReturned,
            exitRemarks,
          }),
        });
        const json = await res.json();
        showToast(json.message || 'Visitor checked out successfully');
      } else if (selectedQuickExit.actionType === 'CONTRACTOR_EXIT') {
        const res = await fetch('/api/contractors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'OUT',
            personCode: selectedQuickExit.code,
            workArea: selectedQuickExit.movementType,
            isHelmetReturned,
            isBadgeReturned,
            exitRemarks,
          }),
        });
        const json = await res.json();
        showToast(json.message || 'Contractor exit recorded');
      }
      setSelectedQuickExit(null);
      mutate();
    } catch (err) {
      showToast('Error recording exit');
    }
  };

  // Filter list by Active Category Tab
  const filteredList = data?.filter((m: any) => {
    if (activeTab === 'EMPLOYEE') return m.category === 'Employee';
    if (activeTab === 'VISITOR') return m.category === 'Visitor';
    if (activeTab === 'CONTRACTOR') return m.category === 'Contractor';
    if (activeTab === 'WARNING') return m.ragStatus === 'RED' || m.ragStatus === 'AMBER';
    return true; // ALL
  });

  return (
    <Shell title="Active Movements & Traffic History">
      <div className="panel shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Gate Traffic Feed & Movement History</h2>
            <p className="text-xs text-slate-500">Live multi-category log with SLA tracking & quick actions</p>
          </div>

          <button onClick={() => mutate()} className="btn alt text-xs font-bold border-slate-300">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Data</span>
          </button>
        </div>

        {/* Date Filter & Search Toolbar */}
        <div className="flex flex-wrap gap-3 mb-4 items-center bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div className="flex items-center gap-1.5 font-bold text-xs text-slate-800">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>Date Filter:</span>
          </div>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="today">Today Only</option>
            <option value="yesterday">Yesterday</option>
            <option value="last7">Last 7 Days</option>
            <option value="all">All History (All Dates)</option>
            <option value="custom">Custom Date</option>
          </select>

          {dateFilter === 'custom' && (
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-white border border-slate-300 rounded-lg px-2 py-1"
            />
          )}

          <div className="relative flex-1 min-w-[200px] ml-auto">
            <input
              type="text"
              placeholder="Search ID / Pass Code / Name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 text-xs font-semibold rounded-lg border border-slate-300"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
          </div>

          <button
            onClick={() => {
              setSearchTerm('');
              setDateFilter('all');
              setActiveTab('ALL');
              mutate();
            }}
            className="btn alt text-xs border-slate-300 font-bold"
          >
            <X className="w-3.5 h-3.5 text-slate-500" />
            <span>Clear Filters</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-4 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'ALL' ? 'bg-[#0f2537] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Traffic ({data?.length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('EMPLOYEE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'EMPLOYEE' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Employees ({data?.filter((m: any) => m.category === 'Employee').length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('VISITOR')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'VISITOR' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Visitors ({data?.filter((m: any) => m.category === 'Visitor').length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('CONTRACTOR')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'CONTRACTOR' ? 'bg-amber-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HardHat className="w-3.5 h-3.5" />
            Contractors ({data?.filter((m: any) => m.category === 'Contractor').length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('WARNING')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'WARNING' ? 'bg-red-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Warnings ({data?.filter((m: any) => m.ragStatus === 'RED' || m.ragStatus === 'AMBER').length ?? 0})
          </button>
        </div>

        {/* Movements Data Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>ID / Code</th>
                <th>Person Name & Detail</th>
                <th>Movement Type</th>
                <th>Source</th>
                <th>Destination / Host</th>
                <th>Date & Time</th>
                <th>Elapsed</th>
                <th>Status / RAG</th>
                <th>Quick Action</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-slate-400">
                    Loading movements feed...
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-slate-500 font-semibold">
                    No movements match the selected date and category filters.
                  </td>
                </tr>
              ) : (
                filteredList.map((m: any) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                        m.category === 'Employee'
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : m.category === 'Visitor'
                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {m.category}
                      </span>
                    </td>

                    <td className="font-bold text-slate-900 font-mono text-xs">{m.code}</td>

                    <td>
                      <div className="font-bold text-slate-900">{m.name}</div>
                      <div className="text-[11px] text-slate-500">{m.subtext}</div>
                    </td>

                    <td className="font-semibold text-slate-800">{m.movementType}</td>
                    <td className="text-slate-600">{m.source}</td>
                    <td className="text-slate-600">{m.destination}</td>
                    <td className="font-bold text-slate-800 text-xs">{formatDateTimeShort(m.outTime)}</td>
                    <td className="font-bold text-slate-800 text-xs">{m.elapsedMins} min</td>

                    <td>
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${m.badgeClass}`}>
                        {m.ragLabel}
                      </span>
                    </td>

                    <td>
                      {m.actionType === 'CLOCK_RETURN' && (
                        <button
                          onClick={() => handleQuickAction(m)}
                          className="btn text-xs px-2.5 py-1 flex items-center gap-1 bg-blue-600 hover:bg-blue-700"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Clock Return</span>
                        </button>
                      )}

                      {m.actionType === 'VISITOR_CHECKOUT' && (
                        <button
                          onClick={() => handleQuickAction(m)}
                          className="btn alt text-xs px-2.5 py-1 flex items-center gap-1 border-purple-300 text-purple-900 hover:bg-purple-50"
                        >
                          <LogOut className="w-3.5 h-3.5 text-purple-600" />
                          <span>Check Out</span>
                        </button>
                      )}

                      {m.actionType === 'CONTRACTOR_EXIT' && (
                        <button
                          onClick={() => handleQuickAction(m)}
                          className="btn alt text-xs px-2.5 py-1 flex items-center gap-1 border-amber-300 text-amber-900 hover:bg-amber-50"
                        >
                          <LogOut className="w-3.5 h-3.5 text-amber-600" />
                          <span>Record Exit</span>
                        </button>
                      )}

                      {m.actionType === 'COMPLETED' && (
                        <span className="text-xs text-slate-400 italic">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Exit PPE Return Verification Modal */}
      {selectedQuickExit && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                {selectedQuickExit.category} Exit & PPE Return Clearance
              </h3>
              <button onClick={() => setSelectedQuickExit(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 mb-4 text-xs">
              <div className="font-extrabold text-sm text-slate-900">{selectedQuickExit.code} - {selectedQuickExit.name}</div>
              <div className="text-slate-600 mt-0.5">Category: <b>{selectedQuickExit.category}</b> • {selectedQuickExit.subtext}</div>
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
                  Safety Helmet Returned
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
                  Visitor / Contractor Badge Returned
                </span>
              </label>
            </div>

            <div className="formrow text-xs">
              <label className="font-bold text-slate-700">Exit Remarks</label>
              <input
                type="text"
                value={exitRemarks}
                onChange={(e) => setExitRemarks(e.target.value)}
                placeholder="Optional exit remarks"
                className="text-xs rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t mt-4 text-xs">
              <button onClick={() => setSelectedQuickExit(null)} className="btn alt font-bold border-slate-300">
                Cancel
              </button>
              <button onClick={handleConfirmQuickExit} className="btn font-extrabold shadow-sm bg-[#0f2537] hover:bg-slate-800">
                Confirm Exit & Save Clearance
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
