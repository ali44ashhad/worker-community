import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Edit3, Eye, Home, Plus, Star, Trash2 } from 'lucide-react';
import RichTextEditor from '../../components/RichTextEditor';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const cardClass =
  'rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm shadow-purple-500/5 backdrop-blur-sm';
const inputClass =
  'w-full rounded-xl border border-purple-100 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-purple-300 focus:ring-2 focus:ring-purple-100';

const blankForm = {
  name: '',
  phone: '',
  email: '',
  category: '',
  description: '',
  experienceYears: '0',
  languages: '',
  addressOrArea: '',
  status: 'active',
  availabilityStatus: 'pending_confirmation',
  availabilityMonth: '',
  availabilityFrom: '',
  availabilityUntil: '',
  policeVerificationStatus: 'pending',
};

const SecretaryHomeHelp = () => {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [needsCommunName, setNeedsCommunName] = useState(false);
  const [communityCommunName, setCommunityCommunName] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [profileImage, setProfileImage] = useState(null);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [removeDocumentIds, setRemoveDocumentIds] = useState([]);
  const [policeVerificationDocument, setPoliceVerificationDocument] = useState(null);

  const loadProfiles = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API_URL}/api/home-help/secretary`);
      setProfiles(res.data?.data?.profiles || []);
      setCategories(res.data?.data?.categories || []);
      setNeedsCommunName(Boolean(res.data?.data?.needsCommunName));
      setCommunityCommunName(res.data?.data?.communityCommunName || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Home Help profiles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const filteredProfiles = useMemo(
    () => selectedCategory
      ? profiles.filter((profile) => profile.category === selectedCategory)
      : profiles,
    [profiles, selectedCategory]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setProfileImage(null);
    setDocuments([]);
    setPoliceVerificationDocument(null);
    setPoliceVerificationDocument(null);
    setRemoveProfileImage(false);
    setRemoveDocumentIds([]);
  };

  const startEdit = (profile) => {
    setEditing(profile);
    setForm({
      name: profile.name || '',
      phone: profile.phone || '',
      email: profile.email || '',
      category: profile.category || '',
      description: profile.description || '',
      experienceYears: String(profile.experienceYears ?? 0),
      languages: (profile.languages || []).join(', '),
      addressOrArea: profile.addressOrArea || '',
      status: profile.status || 'active',
      availabilityStatus: profile.availabilityStatus || 'pending_confirmation',
      availabilityMonth: profile.availabilityMonth || '',
      availabilityFrom: profile.availabilityFrom ? new Date(profile.availabilityFrom).toISOString().slice(0, 10) : '',
      availabilityUntil: profile.availabilityUntil ? new Date(profile.availabilityUntil).toISOString().slice(0, 10) : '',
      policeVerificationStatus: profile.policeVerificationStatus || 'pending',
    });
    setProfileImage(null);
    setDocuments([]);
    setRemoveProfileImage(false);
    setRemoveDocumentIds([]);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    formData.append('removeProfileImage', String(removeProfileImage));
    formData.append('removeDocumentIds', JSON.stringify(removeDocumentIds));
    if (profileImage) formData.append('profileImage', profileImage);
    documents.forEach((file) => formData.append('documents', file));
    if (policeVerificationDocument) {
      formData.append('policeVerificationDocument', policeVerificationDocument);
    }

    try {
      if (editing) {
        await axios.put(`${API_URL}/api/home-help/secretary/${editing._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await axios.post(`${API_URL}/api/home-help/secretary`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      openCreate();
      await loadProfiles();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save Home Help profile');
    } finally {
      setSaving(false);
    }
  };

  const deleteProfile = async (profile) => {
    if (!window.confirm(`Delete ${profile.name}?`)) return;
    try {
      await axios.delete(`${API_URL}/api/home-help/secretary/${profile._id}`);
      await loadProfiles();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete profile');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[var(--purple-primary)]">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">Home Help</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Create and manage Home Help profiles for your community.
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
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className={cardClass}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {editing ? `Edit ${editing.name}` : 'Add Home Help'}
          </h2>
          {editing && (
            <button type="button" onClick={openCreate} className="text-xs font-semibold text-[var(--purple-primary)]">
              Cancel edit
            </button>
          )}
        </div>

        <form onSubmit={saveProfile} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Name</span>
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              className={inputClass}
              required
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Phone</span>
            <input
              value={form.phone}
              onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
              className={inputClass}
              required
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Category</span>
            <select
              value={form.category}
              onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
              className={inputClass}
              required
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category._id} value={category.name}>{category.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Experience years</span>
            <input
              type="number"
              min="0"
              max="100"
              value={form.experienceYears}
              onChange={(event) => setForm((prev) => ({ ...prev, experienceYears: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Languages</span>
            <input
              value={form.languages}
              onChange={(event) => setForm((prev) => ({ ...prev, languages: event.target.value }))}
              placeholder="Hindi, English"
              className={inputClass}
            />
          </label>
          <label className="md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Address / area</span>
            <input
              value={form.addressOrArea}
              onChange={(event) => setForm((prev) => ({ ...prev, addressOrArea: event.target.value }))}
              className={inputClass}
            />
          </label>
          <div className="md:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Description</span>
            <RichTextEditor
              value={form.description}
              onChange={(description) => setForm((prev) => ({ ...prev, description }))}
              placeholder="About the Home Help, work experience and services..."
            />
          </div>

          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Profile status</span>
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
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Availability</span>
            <select
              value={form.availabilityStatus}
              onChange={(event) => setForm((prev) => ({ ...prev, availabilityStatus: event.target.value }))}
              className={inputClass}
            >
              <option value="available">Available</option>
              <option value="not_available">Not Available</option>
              <option value="pending_confirmation">Pending Confirmation</option>
              <option value="expired">Expired</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Availability month</span>
            <input
              type="month"
              value={form.availabilityMonth}
              onChange={(event) => setForm((prev) => ({ ...prev, availabilityMonth: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Police verification</span>
            <select
              value={form.policeVerificationStatus}
              onChange={(event) => setForm((prev) => ({ ...prev, policeVerificationStatus: event.target.value }))}
              className={inputClass}
            >
              <option value="pending">Pending</option>
              <option value="submitted">Submitted</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
            {editing?.policeVerificationDocument?.url && (
              <a
                href={editing.policeVerificationDocument.url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 block text-xs font-semibold text-[var(--purple-primary)]"
              >
                View existing police verification document
              </a>
            )}
            <input
              type="file"
              accept=".pdf,image/*,.doc,.docx"
              onChange={(event) =>
                setPoliceVerificationDocument(event.target.files?.[0] || null)
              }
              className={`${inputClass} mt-2`}
            />
            <span className="mt-1 block text-xs text-[var(--text-secondary)]">
              Upload police verification certificate/document.
            </span>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Available from</span>
            <input
              type="date"
              value={form.availabilityFrom}
              onChange={(event) => setForm((prev) => ({ ...prev, availabilityFrom: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Available until</span>
            <input
              type="date"
              value={form.availabilityUntil}
              onChange={(event) => setForm((prev) => ({ ...prev, availabilityUntil: event.target.value }))}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Profile photo</span>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setProfileImage(event.target.files?.[0] || null)}
              className={inputClass}
            />
            {editing && (
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={removeProfileImage}
                  onChange={(event) => setRemoveProfileImage(event.target.checked)}
                />
                Remove existing photo
              </label>
            )}
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Documents</span>
            <input
              type="file"
              multiple
              onChange={(event) => setDocuments(Array.from(event.target.files || []))}
              className={inputClass}
            />
            <span className="mt-1 block text-xs text-[var(--text-secondary)]">Maximum 10 files, 50MB each.</span>
          </label>

          {editing && (editing.documents || []).length > 0 && (
            <div className="md:col-span-2 rounded-xl border border-purple-100 bg-purple-50/30 p-3">
              <p className="mb-2 text-xs font-semibold text-[var(--text-primary)]">Existing documents</p>
              {(editing.documents || []).map((document) => {
                const id = document.publicId || document._id;
                return (
                  <label key={id} className="mb-2 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={removeDocumentIds.includes(id)}
                      onChange={(event) => setRemoveDocumentIds((prev) =>
                        event.target.checked ? [...prev, id] : prev.filter((value) => value !== id)
                      )}
                    />
                    Remove {document.name || 'Document'}
                  </label>
                );
              })}
            </div>
          )}

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving || needsCommunName}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {editing ? <Edit3 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Home Help'}
            </button>
          </div>
        </form>
      </div>

      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Profiles</h2>
          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className={`${inputClass} max-w-56`}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category._id} value={category.name}>{category.name}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--text-secondary)]">Loading...</p>
        ) : (
          <AnimatePresence>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredProfiles.map((profile) => (
                <motion.div
                  key={profile._id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-purple-100/60 bg-white/90 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {profile.profileImageUrl ? (
                        <img
                          src={profile.profileImageUrl}
                          alt={profile.name}
                          className="h-12 w-12 rounded-xl border border-purple-100 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-[var(--purple-primary)]">
                          <Home className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{profile.name}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {profile.category} · {profile.status}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/secretary/home-help/${profile._id}`, { state: { profile } })
                        }
                        className="rounded-lg border border-purple-100 p-2 text-[var(--purple-primary)] hover:bg-purple-50"
                        title="View details & reviews"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(profile)}
                        className="rounded-lg border border-purple-100 p-2 text-[var(--text-primary)] hover:bg-purple-50"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProfile(profile)}
                        className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[var(--text-secondary)]">
                      {profile.availabilityStatus?.replace('_', ' ') || 'pending confirmation'}
                    </span>
                    <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[var(--text-secondary)]">
                      Police: {profile.policeVerificationStatus || 'pending'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(profile.averageRating || 0).toFixed(1)} ({profile.totalReviews || 0})
                    </span>
                  </div>
                </motion.div>
              ))}
              {!filteredProfiles.length && (
                <div className="col-span-full rounded-xl border border-dashed border-purple-100 py-8 text-center text-sm text-[var(--text-secondary)]">
                  No Home Help profiles found.
                </div>
              )}
            </div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};

export default SecretaryHomeHelp;
