import AnalyticsEvent from "../models/analyticsEvent.model.js";
import User from "../models/user.model.js";
import ProviderProfile from "../models/providerProfile.model.js";
import LocalBusiness from "../models/localBusiness.model.js";
import Vendor from "../models/vendor.model.js";
import { loadRequestUser } from "../middlewares/user.middleware.js";

const allowedEventTypes = new Set([
  "page_view",
  "session_start",
  "signup",
  "login",
  "profile_view",
  "contact_click",
  "call_click",
  "whatsapp_click",
  "email_click",
  "search",
  "category_open",
]);

const normalizePlatform = (value) => {
  const platform = String(value || "").trim().toLowerCase();
  return ["web", "android", "ios"].includes(platform) ? platform : "web";
};

const dateKey = (date) =>
  new Date(date).toISOString().slice(0, 10);

const startOfUtcDay = (value) => {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

const parsePeriod = (req) => {
  const preset = String(req.query.days || "7");
  const now = new Date();
  let start;
  let end = new Date(now);
  end.setUTCHours(23, 59, 59, 999);

  if (req.query.from && req.query.to) {
    start = startOfUtcDay(req.query.from);
    end = new Date(req.query.to);
    end.setUTCHours(23, 59, 59, 999);
  } else {
    const days = ["7", "30", "90"].includes(preset) ? Number(preset) : 7;
    start = startOfUtcDay(now);
    start.setUTCDate(start.getUTCDate() - (days - 1));
  }

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    start = startOfUtcDay(now);
    start.setUTCDate(start.getUTCDate() - 6);
  }
  return { start, end };
};

const buildFilter = (req, start, end) => {
  const filter = { createdAt: { $gte: start, $lte: end } };
  const platform = String(req.query.platform || "all").trim().toLowerCase();
  if (["web", "android", "ios"].includes(platform)) filter.platform = platform;
  const community = String(req.query.community || "").trim().toLowerCase();
  if (community && community !== "all") filter.communityCommunName = community;
  return filter;
};

const createAnalyticsEvent = async (req, res) => {
  try {
    const eventType = String(req.body?.eventType || "").trim();
    if (!allowedEventTypes.has(eventType)) {
      return res.status(400).json({ success: false, message: "Invalid analytics event." });
    }

    const viewer = await loadRequestUser(req);
    const anonymousId = String(req.body?.anonymousId || "").trim().slice(0, 100);
    const sessionId = String(req.body?.sessionId || "").trim().slice(0, 100);
    if (!anonymousId && !sessionId && !viewer) {
      return res.status(400).json({ success: false, message: "Missing analytics identity." });
    }

    const communityCommunName =
      String(req.body?.communityCommunName || viewer?.communityCommunName || "").trim().toLowerCase();
    const entityId = req.body?.entityId ? String(req.body.entityId) : null;

    await AnalyticsEvent.create({
      eventType,
      platform: normalizePlatform(req.body?.platform),
      userId: viewer?._id || null,
      anonymousId,
      sessionId,
      entityType: String(req.body?.entityType || ""),
      entityId:
        entityId && /^[a-f\d]{24}$/i.test(entityId)
          ? entityId
          : null,
      communityCommunName,
      route: String(req.body?.route || "").trim().slice(0, 300),
      source: String(req.body?.source || "").trim().slice(0, 80),
      appVersion: String(req.body?.appVersion || "").trim().slice(0, 40),
    });

    return res.status(201).json({ success: true });
  } catch (error) {
    console.error("createAnalyticsEvent:", error.message);
    return res.status(500).json({ success: false, message: "Unable to record analytics event." });
  }
};

const identityExpression = {
  $cond: [
    { $ne: [{ $ifNull: ["$userId", null] }, null] },
    { $concat: ["user:", { $toString: "$userId" }] },
    { $cond: [
      { $ne: [{ $ifNull: ["$anonymousId", ""] }, ""] },
      { $concat: ["anon:", "$anonymousId"] },
      { $cond: [
        { $ne: [{ $ifNull: ["$sessionId", ""] }, ""] },
        { $concat: ["session:", "$sessionId"] },
        "unknown",
      ] },
    ] },
  ],
};

const getAdminAnalytics = async (req, res) => {
  try {
    const { start, end } = parsePeriod(req);
    const filter = buildFilter(req, start, end);

    const events = await AnalyticsEvent.find(filter).lean();
    const byDayMap = new Map();
    for (let cursor = startOfUtcDay(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      byDayMap.set(dateKey(cursor), {
        date: dateKey(cursor),
        pageviews: 0,
        sessions: 0,
        dau: 0,
        signups: 0,
        profileViews: 0,
        contactClicks: 0,
      });
    }

    const sessions = new Set();
    const identities = new Set();
    const identitiesByDay = new Map();
    const sessionsByDay = new Map();
    const identitiesByPlatform = new Map(["web", "android", "ios"].map((p) => [p, new Set()]));
    const platformMap = new Map(["web", "android", "ios"].map((p) => [
      p,
      { platform: p, pageviews: 0, sessions: 0, dau: 0, signups: 0 },
    ]));
    const communityMap = new Map();
    const profileMap = new Map();

    events.forEach((event) => {
      const day = dateKey(event.createdAt);
      const row = byDayMap.get(day);
      if (event.eventType === "page_view") {
        if (row) row.pageviews += 1;
        const p = platformMap.get(event.platform);
        if (p) p.pageviews += 1;
      }
      if (event.eventType === "session_start" || event.sessionId) {
        if (event.sessionId) sessions.add(event.sessionId);
        if (event.sessionId) {
          if (!sessionsByDay.has(day)) sessionsByDay.set(day, new Set());
          sessionsByDay.get(day).add(event.sessionId);
        }
      }
      if (event.eventType === "profile_view") {
        if (row) row.profileViews += 1;
      }
      if (event.eventType === "contact_click" ||
          ["call_click", "whatsapp_click", "email_click"].includes(event.eventType)) {
        if (row) row.contactClicks += 1;
      }

      const identity = event.userId
        ? `user:${event.userId}`
        : event.anonymousId
          ? `anon:${event.anonymousId}`
          : event.sessionId
            ? `session:${event.sessionId}`
            : "";
      if (identity) {
        identities.add(identity);
        if (!identitiesByDay.has(day)) identitiesByDay.set(day, new Set());
        identitiesByDay.get(day).add(identity);
        identitiesByPlatform.get(event.platform)?.add(identity);
      }

      const community = event.communityCommunName || "public";
      if (!communityMap.has(community)) {
        communityMap.set(community, {
          community,
          activeUsers: 0,
          repeatUsers: 0,
          pageviews: 0,
          sessions: 0,
          signups: 0,
          profileViews: 0,
          contactClicks: 0,
        });
      }
      const communityRow = communityMap.get(community);
      if (event.eventType === "page_view") communityRow.pageviews += 1;
      if (event.eventType === "profile_view") communityRow.profileViews += 1;
      if (event.eventType === "contact_click" ||
          ["call_click", "whatsapp_click", "email_click"].includes(event.eventType)) {
        communityRow.contactClicks += 1;
      }

      if (event.entityType && event.entityId) {
        const key = `${event.entityType}:${event.entityId}`;
        if (!profileMap.has(key)) {
          profileMap.set(key, {
            entityType: event.entityType,
            entityId: String(event.entityId),
            profileViews: 0,
            uniqueVisitors: new Set(),
            contactClicks: 0,
          });
        }
        const profile = profileMap.get(key);
        if (event.eventType === "profile_view") {
          profile.profileViews += 1;
          if (identity) profile.uniqueVisitors.add(identity);
        }
        if (event.eventType === "contact_click" ||
            ["call_click", "whatsapp_click", "email_click"].includes(event.eventType)) {
          profile.contactClicks += 1;
        }
      }
    });

    byDayMap.forEach((row, day) => {
      row.dau = identitiesByDay.get(day)?.size || 0;
      row.sessions = sessionsByDay.get(day)?.size || 0;
    });

    const sessionEvents = await AnalyticsEvent.find({
      ...filter,
      eventType: "session_start",
    }).lean();
    const sessionsByPlatform = new Map(["web", "android", "ios"].map((p) => [p, new Set()]));
    sessionEvents.forEach((event) => {
      if (event.sessionId) sessionsByPlatform.get(event.platform)?.add(event.sessionId);
    });
    platformMap.forEach((row) => {
      row.sessions = sessionsByPlatform.get(row.platform)?.size || 0;
      row.dau = identitiesByPlatform.get(row.platform)?.size || 0;
    });

    const signups = await User.find({
      createdAt: { $gte: start, $lte: end },
    }).select("_id role communityCommunName createdAt").lean();

    signups.forEach((user) => {
      const day = dateKey(user.createdAt);
      if (byDayMap.has(day)) byDayMap.get(day).signups += 1;
      const platformRow = platformMap.get("web");
      if (platformRow) platformRow.signups += 1;
      const community = String(user.communityCommunName || "public").trim().toLowerCase();
      if (!communityMap.has(community)) {
        communityMap.set(community, {
          community,
          activeUsers: 0,
          repeatUsers: 0,
          pageviews: 0,
          sessions: 0,
          signups: 0,
          profileViews: 0,
          contactClicks: 0,
        });
      }
      communityMap.get(community).signups += 1;
    });

    const identityActivity = new Map();
    const communityActivity = new Map();
    events.forEach((event) => {
      const identity = event.userId
        ? `user:${event.userId}`
        : event.anonymousId
          ? `anon:${event.anonymousId}`
          : event.sessionId
            ? `session:${event.sessionId}`
            : "";
      if (!identity) return;
      if (!identityActivity.has(identity)) identityActivity.set(identity, new Set());
      identityActivity.get(identity).add(dateKey(event.createdAt));

      const community = event.communityCommunName || "public";
      if (!communityActivity.has(community)) communityActivity.set(community, new Map());
      if (!communityActivity.get(community).has(identity)) {
        communityActivity.get(community).set(identity, new Set());
      }
      communityActivity.get(community).get(identity).add(dateKey(event.createdAt));
    });

    const repeatUsers = [...identityActivity.values()].filter((days) => days.size >= 2).length;
    communityMap.forEach((row, community) => {
      const activity = communityActivity.get(community) || new Map();
      row.activeUsers = activity.size;
      row.repeatUsers = [...activity.values()].filter((days) => days.size >= 2).length;
      row.sessions = new Set(
        events
          .filter((event) => (event.communityCommunName || "public") === community && event.sessionId)
          .map((event) => event.sessionId)
      ).size;
    });

    const last7Start = new Date(end);
    last7Start.setUTCDate(last7Start.getUTCDate() - 6);
    last7Start.setUTCHours(0, 0, 0, 0);
    const wauFilter = {
      createdAt: { $gte: last7Start, $lte: end },
      ...(filter.platform ? { platform: filter.platform } : {}),
      ...(filter.communityCommunName ? { communityCommunName: filter.communityCommunName } : {}),
    };
    const wauEvents = await AnalyticsEvent.find(wauFilter).lean();
    const wauIds = new Set();
    wauEvents.forEach((event) => {
      const identity = event.userId
        ? `user:${event.userId}`
        : event.anonymousId
          ? `anon:${event.anonymousId}`
          : event.sessionId
            ? `session:${event.sessionId}`
            : "";
      if (identity) wauIds.add(identity);
    });

    const profileEngagement = ["provider", "local_business", "vendor", "home_help"].map((entityType) => {
      const rows = [...profileMap.values()].filter((row) => row.entityType === entityType);
      const profileViews = rows.reduce((sum, row) => sum + row.profileViews, 0);
      const contactClicks = rows.reduce((sum, row) => sum + row.contactClicks, 0);
      const uniqueVisitors = new Set(rows.flatMap((row) => [...row.uniqueVisitors])).size;
      return {
        entityType,
        profileViews,
        uniqueVisitors,
        repeatVisitors: 0,
        contactClicks,
        conversion: profileViews ? Number(((contactClicks / profileViews) * 100).toFixed(2)) : 0,
        activeProfiles: rows.length,
      };
    });

    const providerIds = [...profileMap.entries()]
      .filter(([key]) => key.startsWith("provider:"))
      .map(([, row]) => row.entityId);
    const providerDocs = providerIds.length
      ? await ProviderProfile.find({ _id: { $in: providerIds } })
          .populate("user", "firstName lastName communityCommunName")
          .lean()
      : [];
    const providerNames = new Map(providerDocs.map((provider) => [
      String(provider._id),
      {
        name: [provider.user?.firstName, provider.user?.lastName].filter(Boolean).join(" ") || "Provider",
        community: provider.user?.communityCommunName || "",
      },
    ]));

    const topProfiles = [...profileMap.values()]
      .sort((a, b) =>
        (b.profileViews + b.contactClicks * 2) - (a.profileViews + a.contactClicks * 2)
      )
      .slice(0, 20)
      .map((profile) => {
        const info = providerNames.get(profile.entityId) || {
          name: profile.entityType.replace("_", " "),
          community: "",
        };
        return {
          ...info,
          entityType: profile.entityType,
          entityId: profile.entityId,
          profileViews: profile.profileViews,
          uniqueVisitors: profile.uniqueVisitors.size,
          contactClicks: profile.contactClicks,
          conversion: profile.profileViews
            ? Number(((profile.contactClicks / profile.profileViews) * 100).toFixed(2))
            : 0,
        };
      });

    const topCategories = await AnalyticsEvent.aggregate([
      { $match: { ...filter, eventType: "category_open" } },
      { $group: { _id: "$source", pageviews: { $sum: 1 } } },
      { $sort: { pageviews: -1 } },
      { $limit: 10 },
    ]);

    const topPages = await AnalyticsEvent.aggregate([
      { $match: { ...filter, eventType: "page_view" } },
      {
        $group: {
          _id: { $ifNull: ["$route", "/"] },
          pageviews: { $sum: 1 },
          sessions: { $addToSet: "$sessionId" },
        },
      },
      {
        $project: {
          route: "$_id",
          pageviews: 1,
          sessions: {
            $size: {
              $filter: {
                input: "$sessions",
                as: "session",
                cond: { $ne: ["$$session", ""] },
              },
            },
          },
        },
      },
      { $sort: { pageviews: -1 } },
      { $limit: 50 },
    ]);

    const daily = [...byDayMap.values()];
    const platform = [...platformMap.values()];
    const communities = [...communityMap.values()]
      .filter((row) => row.community !== "public")
      .sort((a, b) => b.pageviews - a.pageviews);

    return res.status(200).json({
      success: true,
      data: {
        period: { start: start.toISOString(), end: end.toISOString() },
        summary: {
          pageviews: events.filter((event) => event.eventType === "page_view").length,
          sessions: sessions.size,
          dau: identities.size ? identities.size : 0,
          wau: wauIds.size,
          mau: identities.size,
          signups: signups.length,
          activeUsers: identities.size,
          repeatUsers,
          profileViews: events.filter((event) => event.eventType === "profile_view").length,
          contactClicks: events.filter((event) =>
            event.eventType === "contact_click" ||
            ["call_click", "whatsapp_click", "email_click"].includes(event.eventType)
          ).length,
        },
        daily,
        platform,
        communities,
        profileEngagement,
        topProfiles,
        topPages: topPages.map((row) => ({
          route: row.route || "/",
          pageviews: row.pageviews || 0,
          sessions: row.sessions || 0,
        })),
        topCategories: topCategories.map((row) => ({
          category: row._id || "Unspecified",
          count: row.pageviews,
        })),
      },
    });
  } catch (error) {
    console.error("getAdminAnalytics:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load analytics." });
  }
};

export {
  createAnalyticsEvent,
  getAdminAnalytics,
};
