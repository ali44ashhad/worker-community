import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Download,
  MousePointerClick,
  RefreshCw,
  Repeat2,
  Users,
  Eye,
  Activity,
  UserPlus,
  MonitorSmartphone,
} from 'lucide-react';
import { getAdminAnalytics } from '../../features/adminSlice';

const cardClass =
  'rounded-2xl border border-purple-100/50 bg-white/80 p-5 shadow-sm shadow-purple-500/5 backdrop-blur-sm';

const inputClass =
  'rounded-xl border border-purple-100 bg-white px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-purple-300 focus:ring-2 focus:ring-purple-100';

const StatCard = ({ label, value, icon: Icon, delay = 0 }) => (
  <motion.div
    className={cardClass}
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
  >
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-[var(--text-secondary)]">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-[var(--text-primary)]">{value}</p>
      </div>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-100 to-fuchsia-100 text-[var(--purple-primary)]">
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </motion.div>
);

const escapeCsv = (value) => {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadCsv = (filename, rows) => {
  const csv = rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const MiniBar = ({ value, max, color = 'bg-[var(--purple-primary)]' }) => (
  <div className="h-2 overflow-hidden rounded-full bg-purple-50">
    <div
      className={`h-full rounded-full ${color}`}
      style={{ width: `${max > 0 ? Math.max(2, (value / max) * 100) : 0}%` }}
    />
  </div>
);

const AdminAnalytics = () => {
  const dispatch = useDispatch();
  const { analytics, analyticsLoading, analyticsError } = useSelector((state) => state.admin);
  const [days, setDays] = useState(7);
  const [platform, setPlatform] = useState('all');
  const [community, setCommunity] = useState('');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [showCustomRange, setShowCustomRange] = useState(false);
  const [topPagesPage, setTopPagesPage] = useState(1);
  const TOP_PAGES_PAGE_SIZE = 5;

  const appliedFilters = useMemo(
    () => ({
      days,
      platform,
      community,
      from: showCustomRange ? customFrom : '',
      to: showCustomRange ? customTo : '',
    }),
    [days, platform, community, showCustomRange, customFrom, customTo]
  );

  useEffect(() => {
    dispatch(getAdminAnalytics({ days, platform, community }));
  }, [dispatch]);

  const applyFilters = () => {
    if (showCustomRange && (!customFrom || !customTo)) return;
    dispatch(getAdminAnalytics(appliedFilters));
  };

  const resetFilters = () => {
    setDays(7);
    setPlatform('all');
    setCommunity('');
    setCustomFrom('');
    setCustomTo('');
    setShowCustomRange(false);
    dispatch(getAdminAnalytics({ days: 7, platform: 'all', community: '' }));
  };

  const summary = analytics?.summary || {};
  const daily = analytics?.daily || [];
  const platforms = analytics?.platform || [];
  const communities = analytics?.communities || [];
  const profileEngagement = analytics?.profileEngagement || [];
  const topProfiles = analytics?.topProfiles || [];
  const topPages = analytics?.topPages || [];
  const topCategories = analytics?.topCategories || [];
  const topPagesTotalPages = Math.max(1, Math.ceil(topPages.length / TOP_PAGES_PAGE_SIZE));
  const visibleTopPages = topPages.slice(
    (topPagesPage - 1) * TOP_PAGES_PAGE_SIZE,
    topPagesPage * TOP_PAGES_PAGE_SIZE
  );
  const peakDay = daily.reduce(
    (peak, row) => (!peak || row.pageviews > peak.pageviews ? row : peak),
    null
  );

  const exportDailyCsv = () => {
    downloadCsv('commun-analytics-daily.csv', [
      ['Date', 'Pageviews', 'Sessions', 'DAU', 'Signups', 'Profile Views', 'Contact Clicks'],
      ...daily.map((row) => [
        row.date,
        row.pageviews,
        row.sessions,
        row.dau,
        row.signups,
        row.profileViews,
        row.contactClicks,
      ]),
    ]);
  };

  const exportPlatformCsv = () => {
    downloadCsv('commun-analytics-platform.csv', [
      ['Platform', 'Pageviews', 'Sessions', 'DAU', 'Signups'],
      ...platforms.map((row) => [row.platform, row.pageviews, row.sessions, row.dau, row.signups]),
    ]);
  };

  const exportCommunityCsv = () => {
    downloadCsv('commun-analytics-community.csv', [
      ['Community', 'Active Users', 'Repeat Users', 'Pageviews', 'Sessions', 'Profile Views', 'Contact Clicks'],
      ...communities.map((row) => [
        row.community,
        row.activeUsers,
        row.repeatUsers,
        row.pageviews,
        row.sessions,
        row.profileViews,
        row.contactClicks,
      ]),
    ]);
  };

  const maxDailyPageviews = Math.max(...daily.map((row) => row.pageviews), 1);
  const maxPlatformViews = Math.max(...platforms.map((row) => row.pageviews), 1);
  const maxCommunityViews = Math.max(...communities.map((row) => row.pageviews), 1);

  useEffect(() => {
    setTopPagesPage(1);
  }, [analytics?.period?.start, analytics?.period?.end, platform, community]);

  return (
    <motion.div
      className="min-h-screen bg-[var(--background-subtle)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      <section className="border-b border-purple-100/60 bg-gradient-to-br from-purple-50/30 via-white to-fuchsia-50/20 py-6 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-[var(--purple-primary)]">
                Admin
              </p>
              <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">Analytics</h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Platform usage, user activity, communities and profile engagement.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-xl border border-purple-100 bg-white px-3.5 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-purple-50"
              >
                <RefreshCw className="h-4 w-4" />
                Reset
              </button>
              <button
                type="button"
                onClick={exportDailyCsv}
                disabled={!daily.length}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-purple-100/60 bg-white/80 p-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex rounded-xl border border-purple-100 bg-white p-1">
              {[7, 30, 90].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setDays(value);
                    setShowCustomRange(false);
                  }}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                    !showCustomRange && days === value
                      ? 'bg-[var(--purple-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:bg-purple-50'
                  }`}
                >
                  {value} Days
                </button>
              ))}
            </div>

            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className={inputClass}
              aria-label="Platform"
            >
              <option value="all">All Platforms</option>
              <option value="web">Web</option>
              <option value="android">Android</option>
              <option value="ios">iOS</option>
            </select>

            <select
              value={community}
              onChange={(e) => setCommunity(e.target.value)}
              className={`${inputClass} max-w-64`}
              aria-label="Community"
            >
              <option value="">All Communities</option>
              {communities.map((row) => (
                <option key={row.community} value={row.community}>
                  {row.community}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowCustomRange((value) => !value)}
              className={`${inputClass} text-[var(--text-secondary)]`}
            >
              Custom range
            </button>

            {showCustomRange && (
              <>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className={inputClass}
                  aria-label="From date"
                />
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className={inputClass}
                  aria-label="To date"
                />
              </>
            )}

            <button
              type="button"
              onClick={applyFilters}
              disabled={showCustomRange && (!customFrom || !customTo)}
              className="rounded-xl bg-gradient-to-r from-[var(--purple-primary)] to-[var(--magenta)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Apply
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-8 sm:px-6">
        {analyticsLoading ? (
          <div className="rounded-2xl border border-purple-100/50 bg-white/80 p-10 text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-purple-100 border-t-[var(--purple-primary)]" />
            <p className="text-sm text-[var(--text-secondary)]">Loading analytics…</p>
          </div>
        ) : analyticsError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {analyticsError}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
              <StatCard label="Pageviews" value={summary.pageviews || 0} icon={Eye} />
              <StatCard label="Sessions" value={summary.sessions || 0} icon={MonitorSmartphone} delay={0.04} />
              <StatCard label="DAU" value={summary.dau || 0} icon={Activity} delay={0.08} />
              <StatCard label="WAU" value={summary.wau || 0} icon={Users} delay={0.12} />
              <StatCard label="Signups" value={summary.signups || 0} icon={UserPlus} delay={0.16} />
              <StatCard label="Repeat Users" value={summary.repeatUsers || 0} icon={Repeat2} delay={0.2} />
            </div>

            {peakDay && (
              <div className="rounded-2xl border border-purple-100/50 bg-purple-50/40 px-5 py-4 text-sm text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">Peak day:</span>{' '}
                {peakDay.date} with {peakDay.pageviews} pageviews
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className={cardClass}>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Top pages/screens</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Pages and app screens with the highest traffic
                </p>
                <div className="mt-4 space-y-3">
                  {visibleTopPages.map((row, index) => {
                    const max = topPages[0]?.pageviews || 1;
                    const rank = (topPagesPage - 1) * TOP_PAGES_PAGE_SIZE + index + 1;
                    return (
                      <div key={row.route} className="rounded-xl border border-purple-100/50 p-3">
                        <div className="mb-2 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                              {rank}. {row.route}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                              {row.sessions} sessions
                            </p>
                          </div>
                          <p className="shrink-0 text-xs font-semibold text-[var(--purple-primary)]">
                            {row.pageviews} pageviews
                          </p>
                        </div>
                        <MiniBar value={row.pageviews} max={max} />
                      </div>
                    );
                  })}
                  {!topPages.length && (
                    <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                      No pageview activity yet.
                    </p>
                  )}
                </div>
                {topPages.length > 0 && (
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-purple-100/60 pt-4">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Page {topPagesPage} of {topPagesTotalPages}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTopPagesPage((page) => Math.max(1, page - 1))}
                        disabled={topPagesPage === 1}
                        className="rounded-lg border border-purple-100 bg-white px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => setTopPagesPage((page) => Math.min(topPagesTotalPages, page + 1))}
                        disabled={topPagesPage === topPagesTotalPages}
                        className="rounded-lg border border-purple-100 bg-white px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <section className={cardClass}>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">Daily performance</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Pageviews and active users by day</p>
                  </div>
                  <BarChart3 className="h-5 w-5 text-[var(--purple-primary)]" />
                </div>
                <div className="max-h-72 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-white text-[var(--text-secondary)]">
                      <tr className="border-b border-purple-100">
                        <th className="px-2 py-2 font-semibold">Date</th>
                        <th className="px-2 py-2 font-semibold">PV</th>
                        <th className="px-2 py-2 font-semibold">Sessions</th>
                        <th className="px-2 py-2 font-semibold">DAU</th>
                        <th className="px-2 py-2 font-semibold">Signups</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...daily].reverse().map((row) => (
                        <tr key={row.date} className="border-b border-purple-50/70">
                          <td className="px-2 py-2 font-medium text-[var(--text-primary)]">{row.date}</td>
                          <td className="px-2 py-2">
                            <span className="mr-2">{row.pageviews}</span>
                            <div className="mt-1 min-w-16">
                              <MiniBar value={row.pageviews} max={maxDailyPageviews} />
                            </div>
                          </td>
                          <td className="px-2 py-2 text-[var(--text-secondary)]">{row.sessions}</td>
                          <td className="px-2 py-2 text-[var(--text-secondary)]">{row.dau}</td>
                          <td className="px-2 py-2 text-[var(--text-secondary)]">{row.signups}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className={cardClass}>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">By platform</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Web, Android and iOS usage</p>
                  </div>
                  <button
                    type="button"
                    onClick={exportPlatformCsv}
                    className="rounded-lg border border-purple-100 p-2 text-[var(--text-secondary)] hover:bg-purple-50"
                    aria-label="Export platform analytics"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-4">
                  {platforms.map((row) => (
                    <div key={row.platform} className="rounded-xl border border-purple-100/60 p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm font-semibold capitalize text-[var(--text-primary)]">{row.platform}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {row.pageviews} pageviews · {row.sessions} sessions
                        </p>
                      </div>
                      <MiniBar value={row.pageviews} max={maxPlatformViews} />
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                        <div><strong>{row.dau}</strong><p className="text-[var(--text-secondary)]">DAU</p></div>
                        <div><strong>{row.signups}</strong><p className="text-[var(--text-secondary)]">Signups</p></div>
                        <div><strong>{row.sessions}</strong><p className="text-[var(--text-secondary)]">Sessions</p></div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className={cardClass}>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">Profile engagement</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Views and contact clicks by entity</p>
                  </div>
                  <MousePointerClick className="h-5 w-5 text-[var(--purple-primary)]" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-purple-100 text-[var(--text-secondary)]">
                        <th className="px-2 py-2">Entity</th>
                        <th className="px-2 py-2">Views</th>
                        <th className="px-2 py-2">Unique</th>
                        <th className="px-2 py-2">Contacts</th>
                        <th className="px-2 py-2">Conversion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profileEngagement.map((row) => (
                        <tr key={row.entityType} className="border-b border-purple-50/70">
                          <td className="px-2 py-3 font-medium capitalize text-[var(--text-primary)]">
                            {row.entityType.replace('_', ' ')}
                          </td>
                          <td className="px-2 py-3">{row.profileViews}</td>
                          <td className="px-2 py-3">{row.uniqueVisitors}</td>
                          <td className="px-2 py-3">{row.contactClicks}</td>
                          <td className="px-2 py-3">{row.conversion}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className={cardClass}>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">Community matrix</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Usage and engagement by community</p>
                  </div>
                  <button
                    type="button"
                    onClick={exportCommunityCsv}
                    className="rounded-lg border border-purple-100 p-2 text-[var(--text-secondary)] hover:bg-purple-50"
                    aria-label="Export community analytics"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
                <div className="max-h-72 space-y-3 overflow-auto">
                  {communities.map((row) => (
                    <div key={row.community} className="rounded-xl border border-purple-100/60 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{row.community}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {row.pageviews} PV · {row.profileViews} profile views
                        </p>
                      </div>
                      <div className="mt-2">
                        <MiniBar value={row.pageviews} max={maxCommunityViews} />
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--text-secondary)]">
                        <span>{row.activeUsers} active</span>
                        <span>{row.repeatUsers} repeat</span>
                        <span>{row.sessions} sessions</span>
                        <span>{row.contactClicks} contacts</span>
                      </div>
                    </div>
                  ))}
                  {!communities.length && (
                    <p className="py-8 text-center text-sm text-[var(--text-secondary)]">No community activity yet.</p>
                  )}
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className={cardClass}>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Top profiles</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Ranked by views and contact engagement</p>
                <div className="mt-4 space-y-2">
                  {topProfiles.map((profile, index) => (
                    <div
                      key={`${profile.entityType}-${profile.entityId}`}
                      className="flex items-center gap-3 rounded-xl border border-purple-100/50 bg-purple-50/20 p-3"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-100 text-xs font-semibold text-[var(--purple-primary)]">
                        {index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">{profile.name}</p>
                        <p className="text-xs capitalize text-[var(--text-secondary)]">
                          {profile.entityType.replace('_', ' ')}
                          {profile.community ? ` · ${profile.community}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right text-xs">
                        <p className="font-semibold text-[var(--purple-primary)]">{profile.profileViews} views</p>
                        <p className="text-[var(--text-secondary)]">{profile.contactClicks} contacts</p>
                      </div>
                    </div>
                  ))}
                  {!topProfiles.length && (
                    <p className="py-8 text-center text-sm text-[var(--text-secondary)]">No profile activity yet.</p>
                  )}
                </div>
              </section>

              <section className={cardClass}>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Top categories</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Categories opened during the selected period</p>
                <div className="mt-4 space-y-3">
                  {topCategories.map((row, index) => {
                    const max = topCategories[0]?.count || 1;
                    return (
                      <div key={row.category} className="rounded-xl border border-purple-100/50 p-3">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                            {index + 1}. {row.category}
                          </p>
                          <p className="text-xs font-semibold text-[var(--purple-primary)]">{row.count}</p>
                        </div>
                        <MiniBar value={row.count} max={max} />
                      </div>
                    );
                  })}
                  {!topCategories.length && (
                    <p className="py-8 text-center text-sm text-[var(--text-secondary)]">No category activity yet.</p>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
};

export default AdminAnalytics;
