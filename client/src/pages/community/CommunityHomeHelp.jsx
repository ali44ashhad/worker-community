import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import { Home, Mail, Phone, Search, Star } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const cardClass =
  'rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm shadow-purple-500/5 backdrop-blur-sm';

const CommunityHomeHelp = () => {
  const { category } = useParams();
  const [profiles, setProfiles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(category || '');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedCategory(category || '');
  }, [category]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (selectedCategory) params.append('category', selectedCategory);
        if (search.trim()) params.append('search', search.trim());
        const res = await axios.get(`${API_URL}/api/home-help/community${params.toString() ? `?${params}` : ''}`);
        setProfiles(res.data?.data?.profiles || []);
        setCategories(res.data?.data?.categories || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load Home Help profiles');
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [selectedCategory, search]);

  const handleContact = async (profile, action) => {
    try {
      const res = await axios.post(`${API_URL}/api/home-help/community/${profile._id}/contact`, { action });
      const data = res.data?.data;
      if (action === 'call' && data?.phone) {
        window.location.href = `tel:${data.phone}`;
      }
      if (action === 'email' && data?.email) {
        window.location.href = `mailto:${data.email}`;
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start contact');
    }
  };

  const visibleProfiles = useMemo(() => profiles, [profiles]);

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
              Verified community help profiles for your neighbourhood.
            </p>
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, area or description..."
              className="w-full rounded-xl border border-purple-100 bg-white py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-purple-300 focus:ring-2 focus:ring-purple-100"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className="rounded-xl border border-purple-100 bg-white px-3 py-2.5 text-sm text-[var(--text-primary)]"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item._id} value={item.name}>{item.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleProfiles.map((profile) => (
            <article key={profile._id} className={`${cardClass} flex flex-col`}>
              <div className="flex items-start gap-3">
                {profile.profileImageUrl ? (
                  <img
                    src={profile.profileImageUrl}
                    alt={profile.name}
                    className="h-16 w-16 rounded-xl border border-purple-100 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-purple-50 text-[var(--purple-primary)]">
                    <Home className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                    {profile.name}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{profile.category}</p>
                  {profile.addressOrArea && (
                    <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{profile.addressOrArea}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-[var(--purple-primary)]">
                  {profile.availabilityStatus?.replace('_', ' ') || 'pending confirmation'}
                </span>
                {profile.policeVerificationStatus === 'verified' && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    Police Verified
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {Number(profile.averageRating || 0).toFixed(1)} ({profile.totalReviews || 0})
                </span>
              </div>

              {profile.description && (
                <div
                  className="mt-4 line-clamp-3 text-sm text-[var(--text-secondary)]"
                  dangerouslySetInnerHTML={{ __html: profile.description }}
                />
              )}

              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Link
                  to={`/community/home-help/profile/${profile._id}`}
                  className="inline-flex items-center justify-center rounded-xl border border-purple-100 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-purple-50"
                >
                  View Profile
                </Link>
                <button
                  type="button"
                  onClick={() => handleContact(profile, 'call')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-100 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-purple-50"
                >
                  <Phone className="h-3.5 w-3.5 text-[var(--purple-primary)]" />
                  Call
                </button>
                <button
                  type="button"
                  onClick={() => handleContact(profile, 'email')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-100 px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-purple-50"
                >
                  <Mail className="h-3.5 w-3.5 text-[var(--purple-primary)]" />
                  Email
                </button>
              </div>
            </article>
          ))}
          {!visibleProfiles.length && (
            <div className="col-span-full rounded-2xl border border-dashed border-purple-100 py-12 text-center text-sm text-[var(--text-secondary)]">
              No active Home Help profiles found.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CommunityHomeHelp;
