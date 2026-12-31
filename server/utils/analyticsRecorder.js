import AnalyticsEvent from "../models/analyticsEvent.model.js";

export const recordAnalyticsEvent = async ({
  eventType,
  platform = "web",
  userId = null,
  anonymousId = "",
  sessionId = "",
  entityType = "",
  entityId = null,
  communityCommunName = "",
  route = "",
  source = "",
  appVersion = "",
}) => {
  try {
    await AnalyticsEvent.create({
      eventType,
      platform,
      userId,
      anonymousId,
      sessionId,
      entityType,
      entityId,
      communityCommunName,
      route,
      source,
      appVersion,
    });
  } catch (error) {
    console.error("recordAnalyticsEvent:", error.message);
  }
};
