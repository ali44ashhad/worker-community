import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Trash2, RefreshCw, MessageSquareWarning } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const AdminDeletionReasons = () => {
  const [reasons, setReasons] = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const fetchReasons = async () => {
    setLoading(true);
    setError('');
    try {
      const apiBase = getApiBase() || '';
      const res = await axios.get(`${apiBase}/api/admin/deletion-reasons`, {
        withCredentials: true,
      });
      if (res.data?.success) {
        setReasons(res.data.data?.reasons || []);
        setSummary(res.data.data?.summary || []);
      } else {
        setError(res.data?.message || 'Could not load deletion reasons.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to fetch deletion reasons.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteReason = async (id) => {
    if (!id || deletingId) return;
    setDeletingId(id);
    setError('');
    try {
      const apiBase = getApiBase() || '';
      const res = await axios.delete(`${apiBase}/api/admin/deletion-reasons/${id}`, {
        withCredentials: true,
      });
      if (res.data?.success) {
        await fetchReasons();
      } else {
        setError(res.data?.message || 'Could not delete record.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete record.');
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    fetchReasons();
  }, []);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
            <MessageSquareWarning className="h-6 w-6 text-red-500" />
            Account Deletion Reasons
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Feedback and mobile number details from users who deleted their accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchReasons}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      {summary.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summary.map((item) => (
            <div
              key={item.category}
              className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {item.category}
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{item.count}</p>
            </div>
          ))}
        </div>
      )}

      {/* Detailed Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Mobile Number</th>
                <th className="px-4 py-3">Reason Category</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Community</th>
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                    Loading deletion reasons...
                  </td>
                </tr>
              ) : reasons.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-500">
                    <Trash2 className="mx-auto mb-2 h-8 w-8 text-gray-300" />
                    No account deletions recorded yet.
                  </td>
                </tr>
              ) : (
                reasons.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {item.deletedAt
                        ? new Date(item.deletedAt).toLocaleString()
                        : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-800">
                      {item.phoneNumber || '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {item.reasonCategory || 'No reason specified'}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-gray-600">
                      {item.reasonDetail || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 capitalize text-gray-700">
                      {item.role || 'customer'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {item.communityName || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 uppercase text-xs font-semibold text-gray-500">
                      {item.platform || 'unknown'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteReason(item._id)}
                        disabled={deletingId === item._id}
                        title="Delete this record"
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingId === item._id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDeletionReasons;
