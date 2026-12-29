import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';
import { Edit3, Plus, Stethoscope, Trash2 } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const cardClass =
  'rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm shadow-purple-500/5 backdrop-blur-sm';
const inputClass =
  'w-full rounded-xl border border-purple-100 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-purple-300 focus:ring-2 focus:ring-purple-100';

const blankForm = {
  doctorName: '',
  specialization: '',
  contactNumber: '',
  otherContactDetails: '',
  address: '',
  hospitalName: '',
  hospitalAddress: '',
  clinicName: '',
  clinicAddress: '',
  designation: '',
  homeVisit: false,
  homeVisitMark: '',
  accolades: '',
  additionalInformation: '',
  practicing: true,
  status: 'active',
};

const SecretaryDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [needsCommunName, setNeedsCommunName] = useState(false);
  const [communityCommunName, setCommunityCommunName] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [photo, setPhoto] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const loadDoctors = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API_URL}/api/doctors/secretary`);
      setDoctors(res.data?.data?.doctors || []);
      setSpecializations(res.data?.data?.specializations || []);
      setNeedsCommunName(Boolean(res.data?.data?.needsCommunName));
      setCommunityCommunName(res.data?.data?.communityCommunName || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, []);

  const filteredDoctors = useMemo(
    () =>
      selectedSpecialization
        ? doctors.filter((doctor) => doctor.specialization === selectedSpecialization)
        : doctors,
    [doctors, selectedSpecialization]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setPhoto(null);
    setRemovePhoto(false);
  };

  const startEdit = (doctor) => {
    setEditing(doctor);
    setForm({
      doctorName: doctor.doctorName || '',
      specialization: doctor.specialization || '',
      contactNumber: doctor.contactNumber || '',
      otherContactDetails: doctor.otherContactDetails || '',
      address: doctor.address || '',
      hospitalName: doctor.hospitalName || '',
      hospitalAddress: doctor.hospitalAddress || '',
      clinicName: doctor.clinicName || '',
      clinicAddress: doctor.clinicAddress || '',
      designation: doctor.designation || '',
      homeVisit: Boolean(doctor.homeVisit),
      homeVisitMark: doctor.homeVisitMark || '',
      accolades: doctor.accolades || '',
      additionalInformation: doctor.additionalInformation || '',
      practicing: doctor.practicing !== false,
      status: doctor.status || 'active',
    });
    setPhoto(null);
    setRemovePhoto(false);
  };

  const saveDoctor = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, String(value)));
    formData.append('removePhoto', String(removePhoto));
    if (photo) formData.append('photo', photo);
    try {
      if (editing) {
        await axios.put(`${API_URL}/api/doctors/secretary/${editing._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await axios.post(`${API_URL}/api/doctors/secretary`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      openCreate();
      await loadDoctors();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save doctor');
    } finally {
      setSaving(false);
    }
  };

  const deleteDoctor = async (doctor) => {
    if (!window.confirm(`Delete ${doctor.doctorName}?`)) return;
    try {
      await axios.delete(`${API_URL}/api/doctors/secretary/${doctor._id}`);
      await loadDoctors();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete doctor');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[var(--purple-primary)]">
            <Stethoscope className="h-5 w-5" />
          </div>

          <div className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Doctors</h2>
              <select
                value={selectedSpecialization}
                onChange={(event) => setSelectedSpecialization(event.target.value)}
                className={`${inputClass} max-w-56`}
              >
                <option value="">All specializations</option>
                {specializations.map((specialization) => (
                  <option key={specialization._id} value={specialization.name}>
                    {specialization.name}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <p className="py-8 text-center text-sm text-[var(--text-secondary)]">Loading...</p>
            ) : (
              <AnimatePresence>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {filteredDoctors.map((doctor) => (
                    <motion.div
                      key={doctor._id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl border border-purple-100/60 bg-white/90 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          {doctor.photoUrl ? (
                            <img
                              src={doctor.photoUrl}
                              alt={doctor.doctorName}
                              className="h-12 w-12 rounded-xl border border-purple-100 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-[var(--purple-primary)]">
                              <Stethoscope className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {doctor.doctorName}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              {doctor.specialization} · {doctor.status}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(doctor)}
                            className="rounded-lg border border-purple-100 p-2 text-[var(--text-primary)] hover:bg-purple-50"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteDoctor(doctor)}
                            className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[var(--text-secondary)]">
                          {doctor.practicing ? 'Practicing' : 'Not Practicing'}
                        </span>
                        <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[var(--text-secondary)]">
                          Home Visit: {doctor.homeVisit ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                  {!filteredDoctors.length && (
                    <div className="col-span-full rounded-xl border border-dashed border-purple-100 py-8 text-center text-sm text-[var(--text-secondary)]">
                      No doctors found.
                    </div>
                  )}
                </div>
              </AnimatePresence>
            )}
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">Doctors</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Create and manage doctors for your community.
              {communityCommunName ? ` Affiliated community: ${communityCommunName}` : ''}
            </p>
          </div>
        </div>
      </div>

      {needsCommunName && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your Secretary account has no Commun handle. Ask Admin to set it.
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className={cardClass}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {editing ? `Edit ${editing.doctorName}` : 'Add Doctor'}
          </h2>
          {editing && (
            <button type="button" onClick={openCreate} className="text-xs font-semibold text-[var(--purple-primary)]">
              Cancel edit
            </button>
          )}
        </div>

        <form onSubmit={saveDoctor} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Doctor Name</span>
            <input
              value={form.doctorName}
              onChange={(event) => setForm((prev) => ({ ...prev, doctorName: event.target.value }))}
              className={inputClass}
              required
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Specialization</span>
            <select
              value={form.specialization}
              onChange={(event) => setForm((prev) => ({ ...prev, specialization: event.target.value }))}
              className={inputClass}
              required
            >
              <option value="">Select specialization</option>
              {specializations.map((specialization) => (
                <option key={specialization._id} value={specialization.name}>
                  {specialization.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Contact No.</span>
            <input
              value={form.contactNumber}
              onChange={(event) => setForm((prev) => ({ ...prev, contactNumber: event.target.value }))}
              className={inputClass}
              required
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Other Contact Details
            </span>
            <input
              value={form.otherContactDetails}
              onChange={(event) => setForm((prev) => ({ ...prev, otherContactDetails: event.target.value }))}
              placeholder="Alternate phones, email"
              className={inputClass}
            />
          </label>
          <label className="md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Address</span>
            <input
              value={form.address}
              onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Hospital</span>
            <input
              value={form.hospitalName}
              onChange={(event) => setForm((prev) => ({ ...prev, hospitalName: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Hospital Address</span>
            <input
              value={form.hospitalAddress}
              onChange={(event) => setForm((prev) => ({ ...prev, hospitalAddress: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Clinic</span>
            <input
              value={form.clinicName}
              onChange={(event) => setForm((prev) => ({ ...prev, clinicName: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Clinic Address</span>
            <input
              value={form.clinicAddress}
              onChange={(event) => setForm((prev) => ({ ...prev, clinicAddress: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Designation</span>
            <input
              value={form.designation}
              onChange={(event) => setForm((prev) => ({ ...prev, designation: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Home Visit</span>
            <select
              value={String(form.homeVisit)}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, homeVisit: event.target.value === 'true' }))
              }
              className={inputClass}
            >
              <option value="false">No</option>
              <option value="true">Yes</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Accolades</span>
            <input
              value={form.accolades}
              onChange={(event) => setForm((prev) => ({ ...prev, accolades: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Practicing</span>
            <select
              value={String(form.practicing)}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, practicing: event.target.value === 'true' }))
              }
              className={inputClass}
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Status</span>
            <select
              value={form.status}
              onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
              className={inputClass}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Photo</span>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setPhoto(event.target.files?.[0] || null)}
              className={inputClass}
            />
            {editing && (
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={removePhoto}
                  onChange={(event) => setRemovePhoto(event.target.checked)}
                />
                Remove existing photo
              </label>
            )}
          </label>
          <label className="md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
              Additional Information
            </span>
            <textarea
              value={form.additionalInformation}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, additionalInformation: event.target.value }))
              }
              className={`${inputClass} min-h-24 resize-y`}
            />
          </label>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving || needsCommunName}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {editing ? <Edit3 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Doctor'}
            </button>
          </div>
        </form>
      </div>

      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Doctors</h2>
          <select
            value={selectedSpecialization}
            onChange={(event) => setSelectedSpecialization(event.target.value)}
            className={`${inputClass} max-w-56`}
          >
            <option value="">All specializations</option>
            {specializations.map((specialization) => (
              <option key={specialization._id} value={specialization.name}>
                {specialization.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--text-secondary)]">Loading...</p>
        ) : (
          <AnimatePresence>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredDoctors.map((doctor) => (
                <motion.div
                  key={doctor._id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-purple-100/60 bg-white/90 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {doctor.photoUrl ? (
                        <img
                          src={doctor.photoUrl}
                          alt={doctor.doctorName}
                          className="h-12 w-12 rounded-xl border border-purple-100 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-[var(--purple-primary)]">
                          <Stethoscope className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {doctor.doctorName}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {doctor.specialization} · {doctor.status}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(doctor)}
                        className="rounded-lg border border-purple-100 p-2 text-[var(--text-primary)] hover:bg-purple-50"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDoctor(doctor)}
                        className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[var(--text-secondary)]">
                      {doctor.practicing ? 'Practicing' : 'Not Practicing'}
                    </span>
                    <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[var(--text-secondary)]">
                      Home Visit: {doctor.homeVisit ? 'Yes' : 'No'}
                    </span>
                  </div>
                </motion.div>
              ))}
              {!filteredDoctors.length && (
                <div className="col-span-full rounded-xl border border-dashed border-purple-100 py-8 text-center text-sm text-[var(--text-secondary)]">
                  No doctors found.
                </div>
              )}
            </div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};

export default SecretaryDoctors;

