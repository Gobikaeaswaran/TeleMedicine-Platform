import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopHeader from '../../components/TopHeader';
import Sidebar from '../../components/Sidebar';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { 
  Users, UserCheck, Calendar, IndianRupee, ShieldCheck, 
  Check, X, FileText, AlertTriangle, ArrowRight, Activity 
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [pendingDocs, setPendingDocs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const [statsRes, pendingRes, logsRes] = await Promise.all([
        api.get('/admin/analytics/overview'),
        api.get('/admin/doctors/pending'),
        api.get('/admin/audit-logs')
      ]);
      setStats(statsRes.data);
      setPendingDocs(pendingRes.data || []);
      setAuditLogs(logsRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (docId, action) => {
    try {
      await api.patch(`/admin/doctors/${docId}/verify?action=${action}`);
      alert(`Doctor application ${action}d successfully`);
      fetchAdminData();
    } catch (err) {
      alert('Error updating status');
    }
  };

  const mockUsers = [
    { name: "Jane Wilson", role: "Admin", roleColor: "bg-teal-50 text-teal-700", email: "jane.wilson@telemedicare.com", status: "Active", date: "Sep 12, 2023" },
    { name: "Mike Chen", role: "Doctor", roleColor: "bg-sky-50 text-sky-700", email: "mike.chen@telemedicare.com", status: "Active", date: "Aug 03, 2024" },
    { name: "Priya Lopez", role: "Patient", roleColor: "bg-slate-100 text-slate-700", email: "priya.lopez@email.com", status: "Suspended", date: "Oct 01, 2024" },
    { name: "David Tan", role: "Finance", roleColor: "bg-indigo-50 text-indigo-700", email: "david.tan@telemedicare.com", status: "Active", date: "Jul 19, 2024" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <TopHeader portalTitle="TelemediCare" subtitle="Admin Dashboard" roleLabel="Admin • Sarah Chen" />
      <div className="flex flex-1">
        <Sidebar activeRole="admin" />

        {/* Main Content Area */}
        <main className="flex-1 p-6 lg:p-8 space-y-6 max-w-7xl mx-auto overflow-y-auto">
          {/* Welcome Header */}
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Dashboard Overview</h1>
            <p className="text-xs text-slate-500 font-medium">
              Monitor platform activity and manage telemedicine operations
            </p>
          </div>

          {/* 4 Metric Cards Matching Mockup 1 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center flex-shrink-0">
                <Users className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Doctors</span>
                <h3 className="text-2xl font-black text-slate-900">{stats?.total_doctors || 128}</h3>
                <p className="text-[10px] font-bold text-teal-600">↑ 12 new pending</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                <Users className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Patients</span>
                <h3 className="text-2xl font-black text-slate-900">{stats?.total_users || '2,436'}</h3>
                <p className="text-[10px] font-bold text-sky-600">↑ 84 this week</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                <Calendar className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Appointments Today</span>
                <h3 className="text-2xl font-black text-slate-900">{stats?.total_appointments || 94}</h3>
                <p className="text-[10px] font-bold text-slate-500">32 completed • 8 ongoing</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                <IndianRupee className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Revenue (MTD)</span>
                <h3 className="text-2xl font-black text-slate-900">₹{stats?.total_revenue_inr || '48,920'}</h3>
                <p className="text-[10px] font-bold text-emerald-600">↑ 6.2% vs last month</p>
              </div>
            </div>
          </div>

          {/* Middle 2-Column Split: Verify Doctors & Payments/Audit */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 6 Columns: Verify Doctors + Complaints */}
            <div className="lg:col-span-6 space-y-6">
              {/* Verify Doctors — Pending Approval */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Verify Doctors — Pending Approval</h3>
                    <p className="text-[10px] text-slate-400">Review and approve new doctor applications</p>
                  </div>
                  <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                    3 Pending
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Doctor Item 1 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-teal-700 text-white font-bold flex items-center justify-center text-xs">
                        DR
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Dr. Emily Rodriguez</h4>
                        <p className="text-[10px] text-slate-500">Cardiology • Submitted 2 days ago • License: CA-98231</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => alert("Approved Dr. Emily Rodriguez")}
                        className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => alert("Rejected")}
                        className="px-3 py-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>

                  {/* Doctor Item 2 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-sky-700 text-white font-bold flex items-center justify-center text-xs">
                        DK
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Dr. Ken Tran</h4>
                        <p className="text-[10px] text-slate-500">Pediatrics • Submitted 1 day ago • License: TX-44109</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => alert("Approved Dr. Ken Tran")}
                        className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => alert("Rejected")}
                        className="px-3 py-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>

                  {/* Doctor Item 3 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-700 text-white font-bold flex items-center justify-center text-xs">
                        AS
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Dr. Aisha Singh</h4>
                        <p className="text-[10px] text-slate-500">Dermatology • Submitted 5 hours ago • License: NY-77922</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => alert("Approved Dr. Aisha Singh")}
                        className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => alert("Rejected")}
                        className="px-3 py-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => navigate('/admin/verifications')}
                  className="text-xs font-bold text-teal-700 hover:underline block text-right w-full"
                >
                  View all 7 pending →
                </button>
              </div>

              {/* Complaints & Support */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                  <h3 className="font-bold text-slate-900 text-sm">Complaints & Support</h3>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                    Open tickets: 3 unresolved
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs">
                        !
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Slow video during consult</h4>
                        <p className="text-[10px] text-slate-500">Patient ID #2841 • Opened 1h ago</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-100 text-red-700">
                      High
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs">
                        !
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Billing dispute</h4>
                        <p className="text-[10px] text-slate-500">Patient ID #1955 • Opened 1 day ago</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-700">
                      Medium
                    </span>
                  </div>
                </div>
                <button className="text-xs font-bold text-teal-700 hover:underline block">
                  Go to Support Inbox →
                </button>
              </div>
            </div>

            {/* Right 6 Columns: Payments & Refunds + Audit Logs */}
            <div className="lg:col-span-6 space-y-6">
              {/* Payments & Refunds */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                  <h3 className="font-bold text-slate-900 text-sm">Payments & Refunds</h3>
                  <span className="text-[10px] text-slate-400">Recent transactions</span>
                </div>

                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold font-mono text-slate-800">TXN-89210</span>
                      <p className="text-[10px] text-slate-500">Patient: James Lee • Appointment #4021</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-emerald-700">+₹120.00</span>
                      <span className="block text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-md mt-0.5">
                        Paid
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold font-mono text-slate-800">RF-55401</span>
                      <p className="text-[10px] text-slate-500">Maria Gonzalez • Refund #1189</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-amber-700">-₹60.00</span>
                      <span className="block text-[9px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded-md mt-0.5">
                        Refunded
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold font-mono text-slate-800">TXN-88993</span>
                      <p className="text-[10px] text-slate-500">Robert Kim • Appointment #4015</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-emerald-700">+₹95.00</span>
                      <span className="block text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-md mt-0.5">
                        Paid
                      </span>
                    </div>
                  </div>
                </div>
                <button className="text-xs font-bold text-teal-700 hover:underline block text-right w-full">
                  View all payments →
                </button>
              </div>

              {/* Audit Logs */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                  <h3 className="font-bold text-slate-900 text-sm">Audit Logs</h3>
                  <span className="text-[10px] text-slate-400">Recent security activity</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-start space-x-2">
                    <span className="w-4 h-4 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                      !
                    </span>
                    <div>
                      <p className="font-bold text-slate-800">Dr. Emily Rodriguez approved by Admin</p>
                      <p className="text-[10px] text-slate-400">Today, 08:45 AM</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2">
                    <span className="w-4 h-4 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                      $
                    </span>
                    <div>
                      <p className="font-bold text-slate-800">Refund processed for TXN-55401 by Finance</p>
                      <p className="text-[10px] text-slate-400">Today, 08:20 AM</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2">
                    <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                      ✓
                    </span>
                    <div>
                      <p className="font-bold text-slate-800">User role updated: nurse_jane → Nurse</p>
                      <p className="text-[10px] text-slate-400">Yesterday, 05:12 PM</p>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => navigate('/admin/audit-logs')}
                  className="text-xs font-bold text-teal-700 hover:underline block text-right w-full"
                >
                  View full audit log →
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Table: User Management */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">User Management</h3>
                <p className="text-[10px] text-slate-400">Manage users, roles, and permissions</p>
              </div>
              <button className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs">
                + Add User
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Created</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {mockUsers.map((u, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-lg bg-teal-600 text-white flex items-center justify-center text-[10px] font-bold">
                          {u.name.substring(0, 2).toUpperCase()}
                        </div>
                        <span>{u.name}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${u.roleColor}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{u.email}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 text-[11px]">{u.date}</td>
                      <td className="py-2.5 px-3 text-right space-x-2 text-[11px]">
                        <span className="text-teal-700 font-bold hover:underline cursor-pointer">Edit</span>
                        <span className="text-slate-400 font-bold hover:underline cursor-pointer">Disable</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
