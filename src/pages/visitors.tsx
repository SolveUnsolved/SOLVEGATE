import React, { useState } from 'react';
import useSWR from 'swr';
import { Shell } from '@/components/layout/Shell';
import { useToast } from '@/components/ui/Toast';
import { Users, UserPlus, LogOut, Printer, AlertTriangle, ShieldCheck, X, Search, CheckCircle2, UserCheck, Eye, Phone, Building } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function VisitorManagement() {
  const { showToast } = useToast();
  const { data, mutate } = useSWR('/api/visitors', fetcher);

  // Registration Form State
  const [visitorName, setVisitorName] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [address, setAddress] = useState('');
  const [hostCode, setHostCode] = useState('E1098');
  const [purpose, setPurpose] = useState('Official');
  const [vehicleNo, setVehicleNo] = useState('');

  // Accompanying Visitors / Group Visit State
  const [accompanyingCount, setAccompanyingCount] = useState('0');
  const [accompanyingNames, setAccompanyingNames] = useState('');
  const [helmetQty, setHelmetQty] = useState('1');
  const [badgeNumber, setBadgeNumber] = useState('B-18');

  // Returning Visitor Auto-Fill State
  const [returningVisitorFound, setReturningVisitorFound] = useState<any>(null);
  const [isSearchingPhone, setIsSearchingPhone] = useState(false);

  // Visitor Details View Modal State
  const [viewDetailsVisitor, setViewDetailsVisitor] = useState<any>(null);

  // Exit Modal State
  const [selectedVisitor, setSelectedVisitor] = useState<any>(null);
  const [isHelmetReturned, setIsHelmetReturned] = useState(true);
  const [isBadgeReturned, setIsBadgeReturned] = useState(true);
  const [exitRemarks, setExitRemarks] = useState('All group members exited - PPE cleared');

  // Auto-lookup returning visitor profile by mobile number
  const handleMobileLookup = async (phoneVal: string) => {
    setContactNo(phoneVal);
    const cleanPhone = phoneVal.trim();

    if (cleanPhone.length >= 10) {
      setIsSearchingPhone(true);
      try {
        const res = await fetch(`/api/visitors?mobile=${encodeURIComponent(cleanPhone)}`);
        const json = await res.json();

        if (res.ok && json.found) {
          setVisitorName(json.visitor.fullName);
          setCompanyName(json.visitor.companyName);
          setAddress(json.visitor.address || '');
          setReturningVisitorFound(json.visitor);
          showToast(`Returning Visitor Found: ${json.visitor.fullName} (${json.visitor.companyName}) - Profile auto-filled`);
        } else {
          setReturningVisitorFound(null);
        }
      } catch (err) {
        setReturningVisitorFound(null);
      } finally {
        setIsSearchingPhone(false);
      }
    } else {
      setReturningVisitorFound(null);
    }
  };

  // Update helmet qty automatically when accompanying count changes
  const handleAccompanyingCountChange = (val: string) => {
    setAccompanyingCount(val);
    const count = parseInt(val || '0', 10);
    const total = 1 + count;
    setHelmetQty(String(total));
    setBadgeNumber(count > 0 ? `B-18..B-${17 + total}` : 'B-18');
  };

  const handleRegisterVisitor = async () => {
    if (!visitorName.trim() || !contactNo.trim() || !companyName.trim()) {
      showToast('Visitor Name, Contact No, and Organization are required');
      return;
    }

    try {
      const res = await fetch('/api/visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorName,
          contactNo,
          companyName,
          address,
          hostCode,
          purpose,
          vehicleNo,
          accompanyingCount,
          accompanyingNames,
          helmetQty,
          badgeNumber,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to register visitor');
        return;
      }

      showToast(json.message);
      setVisitorName('');
      setContactNo('');
      setCompanyName('');
      setAddress('');
      setVehicleNo('');
      setAccompanyingCount('0');
      setAccompanyingNames('');
      setReturningVisitorFound(null);
      mutate();
    } catch (err) {
      showToast('Error registering visitor');
    }
  };

  const handleConfirmExit = async () => {
    if (!selectedVisitor) return;

    try {
      const res = await fetch('/api/visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CHECK_OUT',
          passId: selectedVisitor.id,
          isHelmetReturned,
          isBadgeReturned,
          exitRemarks,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to check out visitor');
        return;
      }

      showToast(json.message);
      setSelectedVisitor(null);
      mutate();
    } catch (err) {
      showToast('Error checking out visitor');
    }
  };

  const totalHeadcount = 1 + parseInt(accompanyingCount || '0', 10);

  return (
    <Shell title="Visitor Management">
      <div className="scope-note text-xs">
        Features <span className="font-bold text-emerald-800">Mobile Auto-Fill for Returning Visitors</span> & <span className="font-bold text-blue-800">Group Visit Check-In</span>.
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        <div className="card border-l-4 border-l-emerald-600 bg-emerald-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Visitors Currently Inside</div>
          <div className="text-3xl font-black text-emerald-800 mt-1">{data?.visitorsInsideCount ?? 0}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">Active on premises</div>
        </div>
        <div className="card border-l-4 border-l-blue-600 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Visits Registered Today</div>
          <div className="text-3xl font-black text-slate-900 mt-1">{data?.visitsTodayCount ?? 0}</div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Total entries today</div>
        </div>
        <div className="card border-l-4 border-l-amber-500 bg-amber-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Helmet / PPE Issued</div>
          <div className="text-3xl font-black text-amber-900 mt-1">{data?.helmetsIssuedCount ?? 0}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-1">Issued safety gear</div>
        </div>
        <div className="card border-l-4 border-l-red-600 bg-red-50/20 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Overdue Exit</div>
          <div className="text-3xl font-black text-red-700 mt-1">{data?.overdueCount ?? 0}</div>
          <div className="text-[11px] text-red-600 font-medium mt-1">Exceeded planned stay</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Panel: Register Visitor Form */}
        <div className="panel shadow-sm">
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-200">
            <UserPlus className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Visitor Registration & Check-In</h2>
          </div>

          <div className="space-y-4">
            {/* Mobile Number Input with Returning Visitor Auto-Fill */}
            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Mobile Number *</label>
              <div className="relative">
                <input
                  type="text"
                  value={contactNo}
                  onChange={(e) => handleMobileLookup(e.target.value)}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full text-xs font-bold pr-8 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => handleMobileLookup(contactNo)}
                  className="absolute right-2 top-2.5 text-blue-600 hover:text-blue-800"
                  title="Lookup Returning Visitor"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Returning Visitor Auto-Fill Notification Banner */}
            {returningVisitorFound && (
              <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 text-xs text-emerald-900 font-semibold flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-bold">Returning Visitor Profile Auto-Filled</div>
                  <div className="text-[11px] text-emerald-700">Last Visit: {new Date(returningVisitorFound.lastVisitTime).toLocaleDateString()}</div>
                </div>
              </div>
            )}

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Primary Visitor Name *</label>
              <input
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Enter lead visitor full name"
                className="text-xs font-bold rounded-lg"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Company / Organization *</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Organization name"
                className="text-xs rounded-lg font-semibold"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Visitor Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Visitor address"
                className="text-xs rounded-lg"
              />
            </div>

            {/* Accompanying Persons Section */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="text-xs font-extrabold text-slate-900 mb-2.5 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                Accompanying Persons (Group Visit)
              </div>

              <div className="grid grid-cols-2 gap-3 mb-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Accompanying Count</label>
                  <input
                    type="number"
                    min="0"
                    value={accompanyingCount}
                    onChange={(e) => handleAccompanyingCountChange(e.target.value)}
                    className="w-full text-xs font-bold rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Total Headcount</label>
                  <input
                    type="text"
                    value={`${totalHeadcount} Person(s)`}
                    disabled
                    className="w-full text-xs font-extrabold bg-blue-100/60 text-blue-900 rounded-lg"
                  />
                </div>
              </div>

              {parseInt(accompanyingCount || '0', 10) > 0 && (
                <div className="mt-2">
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Accompanying Names</label>
                  <input
                    type="text"
                    value={accompanyingNames}
                    onChange={(e) => setAccompanyingNames(e.target.value)}
                    placeholder="e.g. Amit Sharma, Priya Verma"
                    className="w-full text-xs rounded-lg"
                  />
                </div>
              )}
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Whom to Meet (Host)</label>
              <input
                type="text"
                value={hostCode}
                onChange={(e) => setHostCode(e.target.value)}
                placeholder="Search host employee"
                className="text-xs rounded-lg font-semibold"
              />
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Purpose</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="text-xs font-semibold rounded-lg"
              >
                <option>Official</option>
                <option>Personal</option>
                <option>Vendor / Service</option>
                <option>Interview</option>
                <option>Delivery</option>
                <option>Other</option>
              </select>
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Vehicle & Badges</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  placeholder="Vehicle No."
                  className="text-xs rounded-lg"
                />
                <input
                  type="text"
                  value={badgeNumber}
                  onChange={(e) => setBadgeNumber(e.target.value)}
                  placeholder="Badges"
                  className="text-xs font-bold rounded-lg"
                />
              </div>
            </div>

            <div className="formrow">
              <label className="font-bold text-xs text-slate-700">Group Helmets Issued</label>
              <input
                type="number"
                value={helmetQty}
                onChange={(e) => setHelmetQty(e.target.value)}
                className="text-xs font-bold rounded-lg"
              />
            </div>

            <div className="pt-2">
              <button onClick={handleRegisterVisitor} className="btn w-full justify-center bg-[#0f2537] hover:bg-slate-800 font-bold py-2.5 shadow-sm">
                <span>Create Group Visitor Pass & Check In ({totalHeadcount})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: Active Visitors Table */}
        <div className="panel shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900 mb-3 pb-3 border-b border-slate-200">Visitors Currently Inside / Check-Out</h2>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table>
              <thead>
                <tr>
                  <th>Pass #</th>
                  <th>Visitor & Group</th>
                  <th>Host</th>
                  <th>Issued PPE</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!data?.visitors ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400">
                      Loading visitor logs...
                    </td>
                  </tr>
                ) : data.visitors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400 font-medium">
                      No visitors currently inside.
                    </td>
                  </tr>
                ) : (
                  data.visitors.map((v: any) => (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition-colors text-xs">
                      <td className="font-bold text-slate-900 font-mono">
                        <button
                          onClick={() => setViewDetailsVisitor(v)}
                          className="hover:underline hover:text-blue-600 text-left"
                          title="Click to view details"
                        >
                          {v.passNumber}
                        </button>
                      </td>
                      <td>
                        <div
                          onClick={() => setViewDetailsVisitor(v)}
                          className="font-bold text-slate-900 cursor-pointer hover:text-blue-600 hover:underline"
                        >
                          {v.visitorName}
                        </div>
                        {v.accompanyingCount > 0 ? (
                          <div className="text-[11px] font-bold text-blue-700">
                            + {v.accompanyingCount} Accompanying ({v.totalGroupSize} total)
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">{v.companyName}</div>
                        )}
                      </td>
                      <td className="font-semibold text-slate-800">{v.hostName}</td>
                      <td>
                        <span className="bg-slate-100 border border-slate-200 text-[11px] px-2 py-0.5 rounded font-bold text-slate-700">
                          Helmets: {v.helmetQty} | Badges: {v.badgeNumber}
                        </span>
                      </td>
                      <td>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${v.statusClass}`}>
                          {v.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setViewDetailsVisitor(v)}
                            className="btn alt text-[11px] px-2 py-1 font-bold text-slate-700 hover:text-blue-700 border-slate-300"
                            title="View Complete Visitor Details"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" />
                            <span>Details</span>
                          </button>
                          {v.status !== 'Checked Out' && (
                            <button
                              onClick={() => {
                                setSelectedVisitor(v);
                                setIsHelmetReturned(true);
                                setIsBadgeReturned(true);
                              }}
                              className="btn alt text-[11px] px-2 py-1 border-amber-300 text-amber-900 hover:bg-amber-50"
                              title="Check Out Visitor & Group"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              <span>Exit</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Exit Clearance & Group PPE Return Pop-up Modal */}
      {selectedVisitor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                Visitor Group Exit & PPE Return Clearance
              </h3>
              <button onClick={() => setSelectedVisitor(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 mb-4 text-xs">
              <div className="font-extrabold text-sm text-slate-900">
                {selectedVisitor.passNumber} - {selectedVisitor.visitorName}
                {selectedVisitor.accompanyingCount > 0 && ` (+ ${selectedVisitor.accompanyingCount} Accompanying)`}
              </div>
              {selectedVisitor.accompanyingNames && (
                <div className="text-blue-800 font-semibold mt-0.5">Accompanying: {selectedVisitor.accompanyingNames}</div>
              )}
              <div className="text-slate-600 mt-0.5">Company: <b>{selectedVisitor.companyName}</b> • Host: <b>{selectedVisitor.hostName}</b></div>
              <div className="text-slate-500 mt-0.5">Total Group Headcount: <b>{selectedVisitor.totalGroupSize} Persons</b></div>
            </div>

            <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">Group Equipment Return Verification</h4>

            <div className="space-y-2 mb-4">
              <label className="flex items-center gap-3 p-3 rounded-lg border bg-emerald-50/50 border-emerald-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHelmetReturned}
                  onChange={(e) => setIsHelmetReturned(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-slate-800">
                  All {selectedVisitor.helmetQty} Safety Helmets Returned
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
                  All Visitor Badges Returned ({selectedVisitor.badgeNumber})
                </span>
              </label>
            </div>

            {(!isHelmetReturned || !isBadgeReturned) && (
              <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-lg mb-4 text-xs text-amber-900 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Warning: Unreturned Helmets or Badges will flag this group exit as a PPE Exception.</span>
              </div>
            )}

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
              <button onClick={() => setSelectedVisitor(null)} className="btn alt text-xs font-bold border-slate-300">
                Cancel
              </button>
              <button onClick={handleConfirmExit} className="btn text-xs font-extrabold shadow-sm bg-[#0f2537] hover:bg-slate-800">
                Confirm Group Exit ({selectedVisitor.totalGroupSize} Persons)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visitor Details View Modal */}
      {viewDetailsVisitor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in text-xs">
            {/* Header */}
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <div>
                <span className="text-[11px] font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded font-bold border border-slate-200">
                  Pass #{viewDetailsVisitor.passNumber}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                  Visitor & Group Pass Record
                </h3>
              </div>
              <button
                onClick={() => setViewDetailsVisitor(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main Details Card */}
            <div className="space-y-3">
              {/* Status & Timestamps */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-500 font-bold uppercase">Current Status</div>
                  <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-extrabold ${viewDetailsVisitor.statusClass}`}>
                    {viewDetailsVisitor.status}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-500 font-bold uppercase">Duration Inside</div>
                  <div className="font-black text-slate-900 text-sm mt-0.5">{viewDetailsVisitor.elapsedMins} Mins</div>
                </div>
              </div>

              {/* Primary Visitor Info */}
              <div className="bg-blue-50/40 p-3 rounded-lg border border-blue-200">
                <h4 className="font-extrabold text-slate-900 mb-2 text-xs flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  Primary Visitor Information
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Visitor Name</span>
                    <span className="font-extrabold text-slate-900">{viewDetailsVisitor.visitorName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Contact Mobile</span>
                    <span className="font-extrabold text-blue-900">{viewDetailsVisitor.contactNo}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Company / Organization</span>
                    <span className="font-bold text-slate-800">{viewDetailsVisitor.companyName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Visitor Address</span>
                    <span className="font-semibold text-slate-700">{viewDetailsVisitor.address || 'Not specified'}</span>
                  </div>
                </div>
              </div>

              {/* Host & Visit Details */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Whom to Meet (Host)</span>
                  <span className="font-extrabold text-slate-900">{viewDetailsVisitor.hostName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Visit Purpose</span>
                  <span className="font-bold text-slate-800">{viewDetailsVisitor.purpose}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Vehicle Number</span>
                  <span className="font-semibold text-slate-700">{viewDetailsVisitor.vehicleNo || 'On Foot / N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold block uppercase">Check-In Time</span>
                  <span className="font-semibold text-slate-700">
                    {new Date(viewDetailsVisitor.checkInTime).toLocaleString()}
                  </span>
                </div>
                {viewDetailsVisitor.checkOutTime && (
                  <div className="col-span-2 border-t border-slate-200 pt-1.5 mt-1">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Check-Out Time</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(viewDetailsVisitor.checkOutTime).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Group Headcount & Accompanying Names */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Total Group Size</span>
                  <span className="font-black text-blue-900 bg-blue-100 px-2 py-0.5 rounded text-xs border border-blue-200">
                    {viewDetailsVisitor.totalGroupSize} Person(s)
                  </span>
                </div>
                {viewDetailsVisitor.accompanyingCount > 0 ? (
                  <div className="mt-1 pt-1 border-t border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Accompanying Persons ({viewDetailsVisitor.accompanyingCount})</span>
                    <span className="font-semibold text-slate-800">{viewDetailsVisitor.accompanyingNames || 'Names not listed'}</span>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400 italic">Individual Visitor Pass</span>
                )}
              </div>

              {/* Issued Equipment & Return Status */}
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <h4 className="font-extrabold text-slate-900 mb-1.5 text-xs">Issued PPE & Security Badges</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Safety Helmets</span>
                    <span className="font-extrabold text-slate-800">{viewDetailsVisitor.helmetQty} Helmet(s)</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Visitor Badges</span>
                    <span className="font-extrabold text-slate-800">{viewDetailsVisitor.badgeNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Helmet Return</span>
                    <span className={`font-extrabold ${viewDetailsVisitor.isHelmetReturned ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {viewDetailsVisitor.isHelmetReturned ? 'Returned' : 'Exception / Pending'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Badge Return</span>
                    <span className={`font-extrabold ${viewDetailsVisitor.isBadgeReturned ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {viewDetailsVisitor.isBadgeReturned ? 'Returned' : 'Exception / Pending'}
                    </span>
                  </div>
                </div>
                {viewDetailsVisitor.exitRemarks && viewDetailsVisitor.exitRemarks !== '-' && (
                  <div className="mt-2 pt-2 border-t border-slate-200 text-[11px]">
                    <span className="font-bold text-slate-600 block uppercase text-[10px]">Exit Remarks:</span>
                    <span className="text-slate-800 italic">{viewDetailsVisitor.exitRemarks}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex justify-between items-center pt-4 border-t border-slate-200 mt-4">
              <button
                onClick={() => window.print()}
                className="btn alt text-xs font-semibold border-slate-300"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Pass Ticket</span>
              </button>

              <button
                onClick={() => setViewDetailsVisitor(null)}
                className="btn text-xs font-extrabold px-5 bg-[#0f2537] hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
