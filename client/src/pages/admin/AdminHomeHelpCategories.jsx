import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Home, Plus, Search } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const inputClass =
  'w-full rounded-xl border border-purple-100 bg-white px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-purple-300 focus:ring-2 focus:ring-purple-100';

const AdminHomeHelpCategories = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    icon: 'Home',
    sortOrder: '0',
    isActive: true,
  });

  const loadCategories = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      const res = await axios.get(`${API_URL}/api/home-help/admin/categories${params.toString() ? `?${params}` : ''}`);
      setCategories(res.data?.data?.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadCategories, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', icon: 'Home', sortOrder: '0', isActive: true });
    setModalOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setForm({
      name: category.name || '',
      description: category.description || '',
      icon: category.icon || 'Home',
      sortOrder: String(category.sortOrder ?? 0),
      isActive: Boolean(category.isActive),
    });
    setModalOpen(true);
  };

  const saveCategory = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      icon: form.icon.trim() || 'Home',
      sortOrder: Number(form.sortOrder) || 0,
      isActive: Boolean(form.isActive),
    };
    try {
      if (editing) {
        await axios.put(`${API_URL}/api/home-help/admin/categories/${editing._id}`, payload);
      } else {
        await axios.post(`${API_URL}/api/home-help/admin/categories`, payload);
      }
      setModalOpen(false);
      setEditing(null);
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const toggleCategory = async (category) => {
    try {
      await axios.put(`${API_URL}/api/home-help/admin/categories/${category._id}`, {
        isActive: !category.isActive,
      });
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update category');
    }
  };


  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-[var(--purple-primary)]">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">Home Help Categories</h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">Categories are controlled by Admin.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Category
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories..."
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-8 text-center text-sm text-[var(--text-secondary)]">
          Loading...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {categories.map((category) => (
            <div
              key={category._id}
              onClick={() => navigate(`/admin/home-help-categories/${category._id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  navigate(`/admin/home-help-categories/${category._id}`);
                }
              }}
              className="w-full rounded-2xl border border-purple-100/60 bg-white/90 p-4 text-left transition-colors hover:border-purple-300 hover:bg-purple-50/30"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">{category.name}</h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Sort {category.sortOrder ?? 0} · {category.isActive ? 'Active' : 'Inactive'}
                  </p>
                  {category.description && (
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">{category.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      openEdit(category);
                    }}
                    className="rounded-lg border border-purple-100 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-purple-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleCategory(category);
                    }}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                      category.isActive
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {category.isActive ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
              <p className="mt-3 text-xs font-semibold text-[var(--purple-primary)]">
                View & Manage Profiles →
              </p>
            </div>
          ))}
          {!categories.length && (
            <div className="col-span-full rounded-2xl border border-purple-100/60 bg-white/90 p-8 text-center text-sm text-[var(--text-secondary)]">
              No categories found.
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveCategory}
            className="w-full max-w-lg rounded-2xl border border-purple-100 bg-white p-5 shadow-xl"
          >
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {editing ? 'Edit Category' : 'Add Category'}
            </h2>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Name</span>
                <input
                  value={form.name}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  className={inputClass}
                  required
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Description</span>
                <textarea
                  value={form.description}
                  onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                  className={`${inputClass} min-h-20 resize-y`}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Sort Order</span>
                  <input
                    type="number"
                    min="0"
                    value={form.sortOrder}
                    onChange={(event) => setForm((prev) => ({ ...prev, sortOrder: event.target.value }))}
                    className={inputClass}
                  />
                </label>
                <label className="flex items-end pb-2">
                  <span className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
                    />
                    Active
                  </span>
                </label>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-purple-100 px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminHomeHelpCategories;
