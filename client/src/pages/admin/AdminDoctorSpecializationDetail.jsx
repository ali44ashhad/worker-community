import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Stethoscope } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const inputClass =
  'w-full rounded-xl border border-purple-100 bg-white px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-purple-300 focus:ring-2 focus:ring-purple-100';

const AdminDoctorSpecializationDetail = () => {
  const { specializationId } = useParams();
  const navigate = useNavigate();
  const [specialization, setSpecialization] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDoctors = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(
        `${API_URL}/api/doctors/admin/specializations/${specializationId}/doctors`
      );
      setSpecialization(res.data?.data?.specialization || null);
      setDoctors(res.data?.data?.doctors || []);
      setCounts(res.data?.data?.counts || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (specializationId) loadDoctors();
  }, [specializationId]);

  const updateDoctor = async (doctorId, field, value) => {
    try {
      await axios.patch(`${API_URL}/api/doctors/admin/doctors/${doctorId}`, {
        [field]: value,
      });
      await loadDoctors();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update doctor');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <button
        type="button"
        onClick={() => navigate('/admin/doctor-specializations')}
        className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-purple-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Specializations
      </button>

      <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[var(--purple-primary)]">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)] sm:text-xl">
              {specialization?.name || 'Doctor Specialization'}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {specialization?.description || 'Manage doctors in this specialization.'}
            </p>
            {counts && (
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full border border-purple-100 bg-white px-3 py-1 text-xs text-[var(--text-secondary)]">
                  {counts.total} total
                </span>
                <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
                  {counts.active} active
                </span>
                <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs text-blue-700">
                  {counts.practicing} practicing
                </span>
                <span className="rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-xs text-[var(--purple-primary)]">
                  {counts.homeVisit} home visit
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
          Loading doctors...
        </div>
      ) : doctors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-purple-100 bg-white/70 p-10 text-center text-sm text-[var(--text-secondary)]">
          No doctors in this specialization.
        </div>
      ) : (
        <div className="space-y-3">
          {doctors.map((doctor) => (
            <div
              key={doctor._id}
              className="rounded-2xl border border-purple-100/60 bg-white/90 p-4 shadow-sm sm:p-5"
            >
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(260px,1fr)_150px_150px_150px] xl:items-end">
                <div className="flex min-w-0 items-center gap-3">
                  {doctor.photoUrl ? (
                    <img
                      src={doctor.photoUrl}
                      alt={doctor.doctorName}
                      className="h-14 w-14 shrink-0 rounded-xl border border-purple-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-[var(--purple-primary)]">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                      {doctor.doctorName}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {doctor.communityCommunName || 'No community'} · {doctor.contactNumber || 'No phone'}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Views {doctor.profileViews || 0} · Contacts {doctor.contactClicks || 0} · ★ {Number(doctor.averageRating || 0).toFixed(1)} ({doctor.totalReviews || 0})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/admin/doctors/${doctor._id}`, {
                          state: {
                            doctor,
                            backTo: `/admin/doctor-specializations/${specializationId}`,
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
                    value={doctor.status || 'active'}
                    onChange={(event) => updateDoctor(doctor._id, 'status', event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </label>

                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Practicing
                  <select
                    value={String(Boolean(doctor.practicing))}
                    onChange={(event) => updateDoctor(doctor._id, 'practicing', event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>

                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Home Visit
                  <select
                    value={String(Boolean(doctor.homeVisit))}
                    onChange={(event) => updateDoctor(doctor._id, 'homeVisit', event.target.value)}
                    className={`${inputClass} mt-1.5`}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDoctorSpecializationDetail;
