import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Home, Mail, Phone } from 'lucide-react';
import { getApiBase } from '../../utils/apiBase';

const API_URL = getApiBase();
axios.defaults.withCredentials = true;

const CommunityHomeHelpDetail = () => {
  const { profileId } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_URL}/api/home-help/community/${profileId}`);
        setProfile(res.data?.data?.profile || null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    if (profileId) load();
  }, [profileId]);

  const contact = async (action) => {
    try {
      const res = await axios.post(`${API_URL}/api/home-help/community/${profileId}/contact`, { action });
      const data = res.data?.data;
      if (action === 'call' && data?.phone) window.location.href = `tel:${data.phone}`;
      if (action === 'email' && data?.email) window.location.href = `mailto:${data.email}`;
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start contact');
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-sm text-[var(--text-secondary)]">Loading profile...</div>;
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Profile not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      <Link
        to="/community/home-help"
        className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2 text-sm font-semibold text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home Help
      </Link>

      <section className="rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-4">
          {profile.profileImageUrl ? (
            <img
              src={profile.profileImageUrl}
              alt={profile.name}
              className="h-20 w-20 rounded-2xl border border-purple-100 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-purple-50 text-[var(--purple-primary)]">
              <Home className="h-7 w-7" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">{profile.name}</h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{profile.category}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-[var(--purple-primary)]">
                {profile.availabilityStatus?.replace('_', ' ') || 'pending confirmation'}
              </span>
              {profile.policeVerificationStatus === 'verified' && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  Police Verified
                </span>
              )}
            </div>
          </div>
        </div>

        {profile.description && (
          <div
            className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)] [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
            dangerouslySetInnerHTML={{ __html: profile.description }}
          />
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-purple-100/70 p-3">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Experience</p>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{profile.experienceYears || 0} years</p>
          </div>
          <div className="rounded-xl border border-purple-100/70 p-3">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Languages</p>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
              {(profile.languages || []).join(', ') || '—'}
            </p>
          </div>
          <div className="rounded-xl border border-purple-100/70 p-3 sm:col-span-2">
            <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Address / area</p>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{profile.addressOrArea || '—'}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => contact('call')}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
          >
            <Phone className="h-4 w-4 text-[var(--purple-primary)]" />
            Call
          </button>
          <button
            type="button"
            onClick={() => contact('email')}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
          >
            <Mail className="h-4 w-4 text-[var(--purple-primary)]" />
            Email
          </button>
        </div>
      </section>
    </div>
  );
};

export default CommunityHomeHelpDetail;
