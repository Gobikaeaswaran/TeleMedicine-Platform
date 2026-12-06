import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Users, UserCheck, Calendar, IndianRupee, ShieldAlert, History } from 'lucide-react';

const AdminOverview = () => {
  const [stats, setStats] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const statsRes = await api.get('/admin/analytics/overview');
      setStats(statsRes.data);

      const logsRes = await api.get('/admin/audit-logs');
      setAuditLogs(logsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-400">Loading administrator metrics...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Analytics & Compliance Audit</h1>
        <p className="text-sm text-slate-500">Real-time metrics, financial volume, and DPDP security access logs</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Registered Users</p>
            <h3 className="text-2xl font-black text-slate-900">{stats?.total_users || 0}</h3>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Doctors on Board</p>
            <h3 className="text-2xl font-black text-slate-900">{stats?.total_doctors || 0}</h3>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Total Consultations</p>
            <h3 className="text-2xl font-black text-slate-900">{stats?.total_appointments || 0}</h3>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Total Processed</p>
            <h3 className="text-2xl font-black text-slate-900">₹{stats?.total_revenue_inr || 0}</h3>
          </div>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-2">
          <History className="w-5 h-5 text-slate-600" />
          <h3 className="text-base font-bold text-slate-900">Immutable Compliance & Security Audit Trail</h3>
        </div>
        <p className="text-xs text-slate-500">Every KYC status change, PHI consultation record and admin action is logged below.</p>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No security audit logs recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Target Entity</th>
                  <th className="py-2.5 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-slate-400 font-mono">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-bold text-sky-700">{log.action}</td>
                    <td className="py-2.5 px-3 text-slate-700">{log.entity_type} ({log.entity_id.substring(0, 8)})</td>
                    <td className="py-2.5 px-3 text-slate-600">{log.details || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOverview;
