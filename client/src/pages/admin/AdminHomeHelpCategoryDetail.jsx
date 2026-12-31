import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Home } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const inputClass =
  'w-full rounded-xl border border-purple-100 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-purple-300 focus:ring-2 focus:ring-purple-100';

const AdminHomeHelpCategoryDetail = () => {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const [category, setCategory] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [policeDocuments, setPoliceDocuments] = useState({});

  const loadCategory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(
        `${API_URL}/api/home-help/admin/categories/${categoryId}/profiles`
      );
      setCategory(res.data?.data?.category || null);
      setProfiles(res.data?.data?.profiles || []);
      setCounts(res.data?.data?.counts || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load category profiles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (categoryId) loadCategory();
  }, [categoryId]);

  const updateProfile = async (profileId, field, value) => {
    setError('');
    try {
      await axios.patch(`${API_URL}/api/home-help/admin/profiles/${profileId}`, {
        [field]: value,
      });
      await loadCategory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const uploadPoliceVerification = async (profile) => {
    const file = policeDocuments[profile._id];
    if (!file) {
      setError('Please select a police verification document first.');
      return;
    }
    setError('');
    try {
      const formData = new FormData();
      formData.append('policeVerificationDocument', file);
      formData.append(
        'policeVerificationStatus',
        profile.policeVerificationStatus === 'verified'
          ? 'verified'
          : 'submitted'
      );
      await axios.patch(
        `${API_URL}/api/home-help/admin/profiles/${profile._id}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setPoliceDocuments((previous) => {
        const next = { ...previous };
        delete next[profile._id];
        return next;
      });
      await loadCategory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload police verification document');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <button
        type="button"
        onClick={() => navigate('/admin/home-help-categories')}
        className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-purple-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Categories
      </button>

      <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[var(--purple-primary)]">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)] sm:text-xl">
              {category?.name || 'Home Help Category'}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {category?.description || 'Manage Home Help profiles in this category.'}
            </p>
            {counts && (
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full border border-purple-100 bg-white px-3 py-1 text-xs text-[var(--text-secondary)]">
                  {counts.total} total
                </span>
                <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
                  {counts.active} active
                </span>
                <span className="rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-xs text-[var(--purple-primary)]">
                  {counts.available} available
                </span>
                <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs text-blue-700">
                  {counts.policeVerified} police verified
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-10 text-center text-sm text-[var(--text-secondary)]">
          Loading profiles...
        </div>
      ) : profiles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-purple-100 bg-white/70 p-10 text-center text-sm text-[var(--text-secondary)]">
          No profiles in this category.
        </div>
      ) : (
        <div className="space-y-3">
          {profiles.map((profile) => (
            <div
              key={profile._id}
              className="rounded-2xl border border-purple-100/60 bg-white/90 p-4 shadow-sm sm:p-5"
            >
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(240px,1fr)_180px_180px_180px] xl:items-end">
                <div className="flex min-w-0 items-center gap-3">
                  {profile.profileImageUrl ? (
                    <img
                      src={profile.profileImageUrl}
                      alt={profile.name}
                      className="h-14 w-14 shrink-0 rounded-xl border border-purple-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[var(--purple-primary)]">
                      <Home className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                      {profile.name}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {profile.communityCommunName || 'No community'} · {profile.phone || 'No phone'}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Views {profile.profileViews || 0} · Contacts {profile.contactClicks || 0} · ★ {Number(profile.averageRating || 0).toFixed(1)} ({profile.totalReviews || 0})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/admin/home-help-profiles/${profile._id}`, {
                          state: {
                            profile,
                            backTo: `/admin/home-help-categories/${categoryId}`,
                          },
                        })
                      }
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-purple-100 bg-white px-3 py-1.5 text-xs font-semibold text-[var(--purple-primary)] hover:bg-purple-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </button>
                  </div>
                </div>

                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Status
                  <select
                    value={profile.status || 'active'}
                    onChange={(event) => updateProfile(profile._id, 'status', event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </label>

                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Availability
                  <select
                    value={profile.availabilityStatus || 'pending_confirmation'}
                    onChange={(event) => updateProfile(profile._id, 'availabilityStatus', event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  >
                    <option value="available">Available</option>
                    <option value="not_available">Not Available</option>
                    <option value="pending_confirmation">Pending Confirmation</option>
                    <option value="expired">Expired</option>
                  </select>
                </label>

                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Police Verification
                  <select
                    value={profile.policeVerificationStatus || 'pending'}
                    onChange={(event) => updateProfile(profile._id, 'policeVerificationStatus', event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  >
                    <option value="pending">Pending</option>
                    <option value="submitted">Submitted</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  {profile.policeVerificationDocument?.url && (
                    <a
                      href={profile.policeVerificationDocument.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 block truncate text-xs font-semibold text-[var(--purple-primary)]"
                    >
                      View uploaded document
                    </a>
                  )}
                  <input
                    type="file"
                    accept=".pdf,image/*,.doc,.docx"
                    onChange={(event) => setPoliceDocuments((previous) => ({
                      ...previous,
                      [profile._id]: event.target.files?.[0] || null,
                    }))}
                    className={`${inputClass} mt-2 px-2 py-1.5 text-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => uploadPoliceVerification(profile)}
                    disabled={!policeDocuments[profile._id]}
                    className="mt-2 w-full rounded-lg border border-purple-100 px-3 py-2 text-xs font-semibold text-[var(--purple-primary)] hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Upload Police Document
                  </button>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminHomeHelpCategoryDetail;
