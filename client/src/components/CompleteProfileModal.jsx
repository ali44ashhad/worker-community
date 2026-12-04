import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { completeProfile } from '../features/authSlice';
import { getApiBase } from '../utils/apiBase';
import { formatCommunDisplayName } from '../utils/communName';

const inputClass =
  'w-full px-4 py-3 border border-purple-100 rounded-xl bg-white text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--purple-primary)]/30 focus:border-[var(--purple-primary)] transition-all duration-300';

const btnPrimary =
  'flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'flex items-center justify-center gap-2 rounded-xl border border-purple-100 bg-white px-5 py-3.5 text-sm font-semibold text-[var(--text-primary)] transition-all hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60';

const FieldLabel = ({ children }) => (
  <span className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
    {children}
    <span className="text-red-500"> *</span>
  </span>
);

const REMINDER_LIMIT = 3;

const reminderKey = (userId) => `commun-profile-reminders:${userId || 'unknown'}`;

const readReminderCount = (userId) => {
  const raw = Number(localStorage.getItem(reminderKey(userId)));
  return Number.isFinite(raw) && raw > 0 ? raw : 0;
};

const CompleteProfileModal = ({ open, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const userId = useSelector((state) => state.auth.user?._id);
  const apiBase = getApiBase() || '';

  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [reminderCount, setReminderCount] = useState(0);
  const [communities, setCommunities] = useState([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(false);
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    communityCommunName: '',
    otherCommunityName: '',
    flatNumber: '',
  });

  useEffect(() => {
    if (!open) return;
    setReminderCount(readReminderCount(userId));
  }, [open, userId]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setCommunitiesLoading(true);
    (async () => {
      try {
        const res = await fetch(`${apiBase}/api/user/signup-communities`);
        const json = await res.json();
        if (cancelled) return;
        setCommunities(json?.success && Array.isArray(json.data?.communities) ? json.data.communities : []);
      } catch {
        if (!cancelled) {
          setCommunities([]);
          toast.error('Could not load communities.');
        }
      } finally {
        if (!cancelled) setCommunitiesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, apiBase]);

  const mustFinish = reminderCount >= REMINDER_LIMIT;

  const remindLater = () => {
    const next = reminderCount + 1;
    localStorage.setItem(reminderKey(userId), String(next));
    setReminderCount(next);
    onClose?.();
  };

  if (!open) return null;

  const onChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!profile.firstName.trim() || !profile.lastName.trim()) {
      toast.error('Please enter your first and last name.');
      return;
    }
    if (!profile.email.trim()) {
      toast.error('Email is required.');
      return;
    }
    if (profile.password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (profile.password !== profile.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    if (profile.communityCommunName === '__other__') {
      if (!profile.otherCommunityName.trim()) {
        toast.error('Please enter your community name.');
        return;
      }
    } else if (!profile.communityCommunName) {
      toast.error('Please select your community.');
      return;
    }
    if (!profile.flatNumber.trim()) {
      toast.error('Please enter your flat number.');
      return;
    }

    setSaving(true);
    try {
      const data = await dispatch(
        completeProfile({
          firstName: profile.firstName.trim(),
          lastName: profile.lastName.trim(),
          email: profile.email.trim(),
          password: profile.password,
          flatNumber: profile.flatNumber.trim(),
          communityCommunName: profile.communityCommunName,
          otherCommunityName:
            profile.communityCommunName === '__other__' ? profile.otherCommunityName.trim() : '',
        })
      ).unwrap();
      toast.success(data?.message || 'Profile saved.');
      onClose?.();
      const status = data?.user?.accountStatus || 'approved';
      if (status === 'pending' || status === 'rejected') {
        navigate('/pending-approval');
      }
    } catch (err) {
      toast.error(err || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const isOther = profile.communityCommunName === '__other__';

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-3 sm:items-center">
      <form
        onSubmit={onSubmit}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4">
          <h3 className="text-xl font-bold text-[var(--text-primary)]">Complete your profile</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Your number is verified. Add the rest of your details to finish signup.
          </p>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <FieldLabel>First Name</FieldLabel>
              <input name="firstName" value={profile.firstName} onChange={onChange} placeholder="First Name" className={inputClass} required />
            </label>
            <label className="block">
              <FieldLabel>Last Name</FieldLabel>
              <input name="lastName" value={profile.lastName} onChange={onChange} placeholder="Last Name" className={inputClass} required />
            </label>
          </div>
          <label className="block">
            <FieldLabel>Email</FieldLabel>
            <input type="email" name="email" value={profile.email} onChange={onChange} placeholder="Email" autoComplete="email" className={inputClass} required />
          </label>
          <label className="block">
            <FieldLabel>Password</FieldLabel>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={profile.password}
                onChange={onChange}
                placeholder="Min 8 characters"
                autoComplete="new-password"
                minLength={8}
                className={`${inputClass} pr-12`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
              </button>
            </div>
          </label>
          <label className="block">
            <FieldLabel>Confirm Password</FieldLabel>
            <input
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              value={profile.confirmPassword}
              onChange={onChange}
              placeholder="Confirm Password"
              autoComplete="new-password"
              className={inputClass}
              required
            />
          </label>
          <label className="block">
            <FieldLabel>Community</FieldLabel>
            <select
              name="communityCommunName"
              value={profile.communityCommunName}
              onChange={onChange}
              className={inputClass}
              disabled={communitiesLoading}
              required
            >
              <option value="">{communitiesLoading ? 'Loading communities…' : 'Select your community'}</option>
              {communities.map((c) => (
                <option key={c.communName} value={c.communName}>
                  {formatCommunDisplayName(c.communName)}
                </option>
              ))}
              <option value="__other__">Other</option>
            </select>
          </label>
          {isOther && (
            <label className="block">
              <FieldLabel>Community Name</FieldLabel>
              <input
                name="otherCommunityName"
                value={profile.otherCommunityName}
                onChange={onChange}
                placeholder="Enter your community name"
                className={inputClass}
                required
              />
            </label>
          )}
          <label className="block">
            <FieldLabel>Flat / House Number</FieldLabel>
            <input
              name="flatNumber"
              value={profile.flatNumber}
              onChange={onChange}
              placeholder="Flat / House Number"
              className={inputClass}
              required
            />
          </label>
        </div>

        <div className="mt-5 flex gap-3">
          {!mustFinish && (
            <button type="button" onClick={remindLater} className={btnSecondary}>
              Remind me later
            </button>
          )}
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CompleteProfileModal;
