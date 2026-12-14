import React, { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { Shell, useAppState } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { formatDateTimeShort, formatTime } from '@/lib/utils';
import {
  Shield,
  ShieldCheck,
  Users,
  Clock,
  FileCheck,
  ArrowRightLeft,
  UserCheck,
  HardHat,
  LogOut,
  RotateCcw,
  Calendar,
  Monitor,
  Building2,
  AlertCircle,
  ChevronRight,
  Filter,
  X
} from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function SecurityControlTower() {
  const { site } = useAppState();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'ALL' | 'EMPLOYEE' | 'VISITOR' | 'CONTRACTOR' | 'EXCEPTIONS' | 'BETWEEN_SITES' | 'OUTSIDE'>('ALL');

  // Date Filter State
  const [dateFilter, setDateFilter] = useState('all'); // 'today' | 'yesterday' | 'last7' | 'all' | 'custom'
  const [customDate, setCustomDate] = useState('2026-12-10');

  // Quick Exit PPE Verification State
  const [selectedQuickExit, setSelectedQuickExit] = useState<any>(null);
  const [isHelmetReturned, setIsHelmetReturned] = useState(true);
  const [isBadgeReturned, setIsBadgeReturned] = useState(true);
  const [exitRemarks, setExitRemarks] = useState('PPE cleared');

  const { data, error, mutate } = useSWR(`/api/dashboard?site=${encodeURIComponent(site)}&dateFilter=${dateFilter}&customDate=${customDate}`, fetcher, {
    refreshInterval: 3000,
  });

  const isLoading = !data && !error;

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

  // Filter Movements by Active Tab
  const isLiveToday = !dateFilter || dateFilter === 'today';
  const filteredMovements = data?.movements?.filter((m: any) => {
    if (activeTab === 'EMPLOYEE') return m.category === 'Employee';
    if (activeTab === 'VISITOR') return m.category === 'Visitor';
    if (activeTab === 'CONTRACTOR') return m.category === 'Contractor';
    if (activeTab === 'EXCEPTIONS') {
      if (m.category !== 'Employee') return false; // Strictly Employee Return Overruns!
      if (isLiveToday) {
        return !m.inTime && (m.ragStatus === 'RED' || m.ragStatus === 'AMBER' || m.status === 'OVERDUE' || m.status === 'OVERRUN');
      }
      return m.ragStatus === 'RED' || m.ragStatus === 'AMBER' || m.status === 'OVERDUE' || m.status === 'OVERRUN';
    }
    if (activeTab === 'BETWEEN_SITES') return m.category === 'Employee' && m.movementType === 'Inter-site Transfer';
    if (activeTab === 'OUTSIDE') return m.category === 'Employee' && !m.inTime && (m.status === 'IN_TRANSIT' || m.status === 'In transit');
    return true; // ALL
  });

  return (
    <Shell title="Security Control Tower">
      {/* Quick Action Toolbar */}
      <div className="flex flex-wrap gap-2.5 mb-5 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <Link href="/kiosk" className="btn shadow-xs bg-[#0f2537] hover:bg-slate-800">
          <Monitor className="w-4 h-4 text-blue-400" />
          <span>Record Kiosk Movement</span>
        </Link>
        <Link href="/visitors" className="btn alt shadow-2xs">
          <Users className="w-4 h-4 text-purple-600" />
          <span>Register Visitor</span>
        </Link>
        <Link href="/contractors" className="btn alt shadow-2xs">
          <HardHat className="w-4 h-4 text-amber-600" />
          <span>Contractor Entry</span>
        </Link>
        <Link href="/green-pass" className="btn alt shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Green Pass Directory</span>
        </Link>
        <Link href="/employee-pass" className="btn alt shadow-2xs">
          <FileCheck className="w-4 h-4 text-blue-600" />
          <span>Create Employee Pass</span>
        </Link>
      </div>

      {/* Date Filter Bar */}
      <div className="flex flex-wrap gap-3 mb-5 items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span>Date Filter Scope:</span>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-blue-500 cursor-pointer"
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
              className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1"
            />
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>Live feed auto-sync (3s)</span>
        </div>
      </div>

      {/* Interactive Headcount Summary Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <div
          onClick={() => setActiveTab('EMPLOYEE')}
          className="card border-l-4 border-l-blue-600 cursor-pointer hover:shadow-md transition-all group"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Site 1 Roster</span>
            <span className="text-[10px] text-blue-600 font-extrabold group-hover:underline">Filter</span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.site1Count ?? 1245}</div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">Active Site Workforce</div>
        </div>

        <div
          onClick={() => setActiveTab('EMPLOYEE')}
          className="card border-l-4 border-l-blue-600 cursor-pointer hover:shadow-md transition-all group"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Site 2 Roster</span>
            <span className="text-[10px] text-blue-600 font-extrabold group-hover:underline">Filter</span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.site2Count ?? 684}</div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">Secondary Site Roster</div>
        </div>

        <div
          onClick={() => setActiveTab('BETWEEN_SITES')}
          className="card border-l-4 border-l-amber-500 cursor-pointer hover:shadow-md transition-all bg-amber-50/20 group"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Between Sites</span>
            <span className="text-[10px] text-amber-600 font-extrabold group-hover:underline">Filter</span>
          </div>
          <div className="text-3xl font-black text-amber-950 mt-1">{data?.betweenSitesCount ?? 0}</div>
          <div className="text-[11px] text-amber-700/80 font-medium mt-1">Inter-site Transit</div>
        </div>

        <div
          onClick={() => setActiveTab('OUTSIDE')}
          className="card border-l-4 border-l-slate-800 cursor-pointer hover:shadow-md transition-all bg-slate-50 group"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Outside Premises</span>
            <span className="text-[10px] text-slate-700 font-extrabold group-hover:underline">Filter</span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.outsideCount ?? 0}</div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Currently Out of Plant</div>
        </div>
      </div>

      {/* Interactive Alert & Access Summary Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div
          onClick={() => setActiveTab('EXCEPTIONS')}
          className="card border-l-4 border-l-red-600 cursor-pointer hover:shadow-md transition-all bg-red-50/30 group"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Delayed Returns</span>
            <span className="text-[10px] text-red-600 font-extrabold group-hover:underline">Filter</span>
          </div>
          <div className="text-3xl font-black text-red-700 mt-1">{data?.delayedReturnsCount ?? 0}</div>
          <div className="text-[11px] text-red-600 font-medium mt-1">Overdue SLA Returns</div>
        </div>

        <div
          onClick={() => setActiveTab('VISITOR')}
          className="card border-l-4 border-l-purple-600 cursor-pointer hover:shadow-md transition-all bg-purple-50/20 group"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Active Visitors</span>
            <span className="text-[10px] text-purple-600 font-extrabold group-hover:underline">Filter</span>
          </div>
          <div className="text-3xl font-black text-purple-900 mt-1">{data?.visitorsInsideCount ?? 0}</div>
          <div className="text-[11px] text-purple-700 font-medium mt-1">Visitors On Premises</div>
        </div>

        <div
          onClick={() => setActiveTab('CONTRACTOR')}
          className="card border-l-4 border-l-amber-600 cursor-pointer hover:shadow-md transition-all bg-amber-50/20 group"
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Active Contractors</span>
            <span className="text-[10px] text-amber-600 font-extrabold group-hover:underline">Filter</span>
          </div>
          <div className="text-3xl font-black text-amber-900 mt-1">{data?.contractorsInsideCount ?? 0}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">Contractor Workforce</div>
        </div>

        <Link href="/missing-id" className="card border-l-4 border-l-amber-500 cursor-pointer hover:shadow-md transition-all group">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            <span>Missing ID Pending</span>
            <span className="text-[10px] text-amber-600 font-extrabold group-hover:underline">View Inbox</span>
          </div>
          <div className="text-3xl font-black text-amber-700 mt-1">{data?.missingIdPendingCount ?? 0}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">Awaiting Gate Approval</div>
        </Link>
      </div>

      {/* Main Panel: Unified Multi-Category Live Feed */}
      <div className="panel shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Live Gate Movements Feed</h2>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={() => mutate()} className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1.5 border border-blue-200 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refresh Feed</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-4 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'ALL' ? 'bg-[#0f2537] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Traffic ({data?.movements?.length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('EMPLOYEE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'EMPLOYEE' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Employees ({data?.movements?.filter((m: any) => m.category === 'Employee').length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('BETWEEN_SITES')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'BETWEEN_SITES' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Between Sites ({data?.movements?.filter((m: any) => m.category === 'Employee' && m.movementType === 'Inter-site Transfer').length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('OUTSIDE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'OUTSIDE' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Outside Premises ({data?.movements?.filter((m: any) => m.category === 'Employee' && !m.inTime && (m.status === 'IN_TRANSIT' || m.status === 'In transit')).length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('VISITOR')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'VISITOR' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Visitors ({data?.movements?.filter((m: any) => m.category === 'Visitor').length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('CONTRACTOR')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'CONTRACTOR' ? 'bg-amber-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HardHat className="w-3.5 h-3.5" />
            Contractors ({data?.movements?.filter((m: any) => m.category === 'Contractor').length ?? 0})
          </button>

          <button
            onClick={() => setActiveTab('EXCEPTIONS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'EXCEPTIONS' ? 'bg-red-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Overdue / Alerts ({data?.movements?.filter((m: any) => !m.inTime && (m.ragStatus === 'RED' || m.ragStatus === 'AMBER' || m.status === 'OVERDUE')).length ?? 0})
          </button>
        </div>

        {/* Unified Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>ID / Code</th>
                <th>Person Name & Detail</th>
                <th>Movement Type</th>
                <th>From Gate</th>
                <th>Destination / Host</th>
                <th>Date & Time</th>
                <th>Elapsed</th>
                <th>Status / RAG</th>
                <th>Quick Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-slate-400">
                    Loading multi-category live feed...
                  </td>
                </tr>
              ) : filteredMovements?.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-slate-500 font-semibold">
                    No movements recorded under this date and category filter.
                  </td>
                </tr>
              ) : (
                filteredMovements?.map((item: any) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                        item.category === 'Employee'
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : item.category === 'Visitor'
                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {item.category}
                      </span>
                    </td>

                    <td className="font-bold text-slate-900 font-mono text-xs">{item.code}</td>

                    <td>
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500">{item.subtext}</div>
                    </td>

                    <td className="font-semibold text-slate-800">{item.movementType}</td>
                    <td className="text-slate-600">{item.source}</td>
                    <td className="text-slate-600">{item.destination}</td>
                    <td className="font-bold text-slate-800 text-xs">{formatDateTimeShort(item.outTime)}</td>
                    <td className="font-bold text-slate-800 text-xs">{item.elapsedMins} min</td>

                    <td>
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${item.badgeClass}`}>
                        {item.ragLabel}
                      </span>
                    </td>

                    <td>
                      {item.actionType === 'CLOCK_RETURN' && (
                        <button
                          onClick={() => handleQuickAction(item)}
                          className="btn text-xs px-2.5 py-1 flex items-center gap-1 bg-blue-600 hover:bg-blue-700"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Clock Return</span>
                        </button>
                      )}

                      {item.actionType === 'VISITOR_CHECKOUT' && (
                        <button
                          onClick={() => handleQuickAction(item)}
                          className="btn alt text-xs px-2.5 py-1 flex items-center gap-1 border-purple-300 text-purple-900 hover:bg-purple-50"
                        >
                          <LogOut className="w-3.5 h-3.5 text-purple-600" />
                          <span>Check Out</span>
                        </button>
                      )}

                      {item.actionType === 'CONTRACTOR_EXIT' && (
                        <button
                          onClick={() => handleQuickAction(item)}
                          className="btn alt text-xs px-2.5 py-1 flex items-center gap-1 border-amber-300 text-amber-900 hover:bg-amber-50"
                        >
                          <LogOut className="w-3.5 h-3.5 text-amber-600" />
                          <span>Record Exit</span>
                        </button>
                      )}

                      {item.actionType === 'COMPLETED' && (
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
