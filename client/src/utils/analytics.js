import axios from 'axios';
import { getApiBase } from './apiBase';

const API_URL = getApiBase();

const getOrCreateId = (storage, key) => {
  try {
    const existing = storage.getItem(key);
    if (existing) return existing;
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    storage.setItem(key, id);
    return id;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
};

export const getAnalyticsIdentity = () => {
  const anonymousId = getOrCreateId(window.localStorage, 'commun.analytics.anonymousId');
  const sessionId = getOrCreateId(window.sessionStorage, 'commun.analytics.sessionId');
  return { anonymousId, sessionId };
};

export const trackAnalyticsEvent = async ({
  eventType,
  route = window.location.pathname + window.location.search,
  source = '',
  entityType = '',
  entityId = null,
  communityCommunName = '',
} = {}) => {
  if (!eventType) return;
  const { anonymousId, sessionId } = getAnalyticsIdentity();
  try {
    await axios.post(`${API_URL}/api/analytics/event`, {
      eventType,
      platform: 'web',
      anonymousId,
      sessionId,
      route,
      source,
      entityType,
      entityId,
      communityCommunName,
    }, {
      withCredentials: true,
    });
  } catch {
    // Analytics must not block application behavior.
  }
};
