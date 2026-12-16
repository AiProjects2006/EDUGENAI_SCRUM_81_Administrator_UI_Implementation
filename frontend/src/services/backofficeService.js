const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:8087';
const BACKOFFICE_URL = import.meta.env.VITE_BACKOFFICE_URL || 'http://localhost:8086';
const STORAGE_KEY = 'admin_courses';

const DEFAULT_COURSES = [];

const UNNECESSARY_TITLES = [
  'junior science',
  'elementary mathematics',
  'english grammar',
  'science explorer',
  'test course 999',
  'test new course',
  'direct gateway'
];

export const isLegacyDefaultCourse = (course) => {
  if (!course) return false;
  const t = (course.title || course.name || '').trim().toLowerCase();
  return UNNECESSARY_TITLES.some(p => t.includes(p));
};

export const purgeJunkCourses = () => {
  try {
    const keys = [STORAGE_KEY, 'courses', 'creator_courses', 'student_courses', 'user_courses'];
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(c => !isLegacyDefaultCourse(c));
          if (cleaned.length !== parsed.length) {
            localStorage.setItem(key, JSON.stringify(cleaned));
          }
        }
      }
    }
  } catch (_) { }
};

if (typeof window !== 'undefined') {
  purgeJunkCourses();
}

const broadcastCourseChange = (type = 'COURSES_UPDATED', payload = null) => {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('edugenai_channel');
      channel.postMessage({ type, payload, timestamp: Date.now() });
      channel.close();
    }
  } catch (_) { }

  try {
    // Only dispatch custom event, do NOT trigger synthetic window 'storage' event which causes infinite loops
    window.dispatchEvent(new CustomEvent('coursesUpdated', { detail: { type, payload } }));
  } catch (_) { }
};

const isJwtToken = (tok) => {
  if (!tok || typeof tok !== 'string') return false;
  const parts = tok.split('.');
  if (parts.length !== 3 || parts[0].length < 8) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (payload && typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now() + 15000) {
      return false;
    }
    return true;
  } catch (_) {
    return false;
  }
};

const clearInvalidBearerToken = () => {
  try {
    const raw = localStorage.getItem('access_token');
    if (raw && raw.split('.').length === 3) {
      localStorage.setItem('access_token', 'session_active');
    }
  } catch (_) {}
};

const getStoredLocalCourses = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('courses') || localStorage.getItem('creator_courses');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(c => !isLegacyDefaultCourse(c));
      }
    }
  } catch (e) {
    console.error('Failed reading courses from localStorage:', e);
  }
  return [];
};

export const deduplicateCourses = (courses = []) => {
  const seen = new Set();
  const result = [];
  for (const c of courses) {
    if (!c || isLegacyDefaultCourse(c)) continue;
    const key = (c.title || c.name || '').trim().toLowerCase();
    const idKey = String(c.id || c.courseId || '');
    if (key && seen.has(key)) continue;
    if (idKey && seen.has(`id_${idKey}`)) continue;
    if (key) seen.add(key);
    if (idKey) seen.add(`id_${idKey}`);
    result.push(c);
  }
  return result;
};

const saveStoredLocalCourses = (courses) => {
  try {
    const deduped = deduplicateCourses(courses);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
    localStorage.setItem('courses', JSON.stringify(deduped));
    localStorage.setItem('creator_courses', JSON.stringify(deduped));
    broadcastCourseChange('COURSES_UPDATED', deduped);
  } catch (e) {
    console.error('Failed saving courses to localStorage:', e);
  }
};

/**
 * Normalizes course status for Admin UI view
 */
const normalizeAdminCourse = (c) => {
  let status = c.status || 'Approved';
  if (status.equalsIgnoreCase ? status.equalsIgnoreCase('published') : status.toLowerCase() === 'published') {
    status = 'Approved';
  } else if (status.equalsIgnoreCase ? status.equalsIgnoreCase('draft') : status.toLowerCase() === 'draft') {
    status = 'Pending';
  }

  return {
    id: c.id || c.courseId,
    courseId: c.courseId || c.id,
    title: c.title || c.name || 'Untitled Course',
    creator: c.creator || c.author || 'Content Creator',
    subject: c.subject || 'General',
    grade: c.grade || c.gradeLevel || 'Grade 3',
    status: status,
    date: c.date || c.createdAt || new Date().toISOString().slice(0, 10),
    description: c.description || '',
    lessons: c.lessons || 10,
    activities: c.activities || 5
  };
};

const requestBackoffice = async (endpoint, options = {}) => {
  const token = localStorage.getItem('access_token');
  const validToken = isJwtToken(token) ? token : null;
  if (!validToken && token && token.split('.').length === 3) {
    clearInvalidBearerToken();
  }
  const headers = {
    'Content-Type': 'application/json',
    ...(validToken ? { Authorization: `Bearer ${validToken}` } : {}),
    ...(options.headers || {})
  };

  const isMutation = options.method && options.method.toUpperCase() !== 'GET';

  // Primary: API Gateway (:8087) -> Backoffice API (:8086) per system architecture diagram
  try {
    let res = await fetch(`${GATEWAY_URL}/api/v1/backoffice${endpoint}`, {
      ...options,
      headers
    });

    if (res.status === 401 && headers.Authorization) {
      clearInvalidBearerToken();
      const retryHeaders = { ...headers };
      delete retryHeaders.Authorization;
      res = await fetch(`${GATEWAY_URL}/api/v1/backoffice${endpoint}`, {
        ...options,
        headers: retryHeaders
      });
    }

    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      return json && json.data !== undefined ? json.data : json;
    }
    if (isMutation && res.status < 500) {
      const errJson = await res.json().catch(() => null);
      throw new Error((errJson && errJson.message) || `Request failed with status ${res.status}`);
    }
  } catch (gatewayErr) {
    if (isMutation && !gatewayErr.message?.includes('Failed to fetch') && !gatewayErr.message?.includes('NetworkError')) {
      throw gatewayErr;
    }
  }

  // Offline Fallback: Direct Backoffice API (:8086) if API Gateway container is down
  try {
    let res = await fetch(`${BACKOFFICE_URL}/api/v1/backoffice${endpoint}`, {
      ...options,
      headers
    });

    if (res.status === 401 && headers.Authorization) {
      const retryHeaders = { ...headers };
      delete retryHeaders.Authorization;
      res = await fetch(`${BACKOFFICE_URL}/api/v1/backoffice${endpoint}`, {
        ...options,
        headers: retryHeaders
      });
    }

    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      return json && json.data !== undefined ? json.data : json;
    }
    const errJson = await res.json().catch(() => null);
    throw new Error((errJson && errJson.message) || `Request failed with status ${res.status}`);
  } catch (backofficeErr) {
    throw new Error(backofficeErr.message || 'Backoffice API currently unreachable');
  }
};

export const fetchCoursesFromBackoffice = async (status = '', search = '') => {
  let combined = [];

  // 1. Fetch via API Gateway (:8087) -> Backoffice API (:8086) -> Course Service (:8082) + Enrollment Service (:8084)
  try {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (search) params.append('search', search);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await requestBackoffice(`/courses${qs}`);
    if (Array.isArray(data) && data.length > 0) {
      combined = [...combined, ...data];
    }
  } catch (err) {
    console.warn('Backoffice API request skipped/failed in Admin UI:', err.message);
  }

  // 2. Supplement from localStorage cache when offline
  const local = getStoredLocalCourses();
  if (Array.isArray(local) && local.length > 0) {
    combined = [...local, ...combined];
  }

  let list = deduplicateCourses(combined.map(normalizeAdminCourse));

  if (status) {
    list = list.filter((c) => (c.status || '').toLowerCase() === status.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    list = list.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(q) ||
        (c.subject || '').toLowerCase().includes(q) ||
        (c.creator || '').toLowerCase().includes(q)
    );
  }
  return list;
};

export const updateCourseInBackoffice = async (id, courseData) => {
  let updatedCourse = null;
  try {
    updatedCourse = await requestBackoffice(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(courseData)
    });
  } catch (err) {
    console.warn('Network error updating course:', err.message);
  }

  const current = getStoredLocalCourses();
  const updated = current.map((c) => {
    if (String(c.id) === String(id)) {
      return { ...c, ...courseData, ...(updatedCourse || {}) };
    }
    return c;
  });
  saveStoredLocalCourses(updated);
  return updatedCourse || courseData;
};

export const updateCourseStatusInBackoffice = async (id, status) => {
  try {
    await requestBackoffice(`/courses/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  } catch (err) {
    console.warn('Network error updating course status:', err.message);
  }

  const current = getStoredLocalCourses();
  const updated = current.map((c) =>
    String(c.id) === String(id) ? { ...c, status } : c
  );
  saveStoredLocalCourses(updated);
};

export const deleteCourseInBackoffice = async (id) => {
  try {
    await requestBackoffice(`/courses/${id}`, {
      method: 'DELETE'
    });
  } catch (err) {
    console.warn('Network error deleting course:', err.message);
  }

  const current = getStoredLocalCourses();
  const updated = current.filter((c) => String(c.id) !== String(id));
  saveStoredLocalCourses(updated);
};

export const fetchCourseStatsFromBackoffice = async () => {
  try {
    const stats = await requestBackoffice('/courses/stats');
    if (stats) return stats;
  } catch (err) {
    console.warn('Using local stats computation in Admin UI:', err.message);
  }

  const all = getStoredLocalCourses();
  return {
    totalCourses: all.length,
    approvedCourses: all.filter((c) => (c.status || '').toLowerCase() === 'approved' || (c.status || '').toLowerCase() === 'published').length,
    pendingCourses: all.filter((c) => (c.status || '').toLowerCase() === 'pending' || (c.status || '').toLowerCase() === 'draft').length,
    archivedCourses: all.filter((c) => (c.status || '').toLowerCase() === 'archived').length
  };
};

/**
 * BFF Platform Overview (Gateway -> Backoffice API -> User + Course + Activity + Enrollment Services)
 */
export const fetchBackofficeOverview = async () => {
  return requestBackoffice('/overview');
};

/**
 * BFF User Management (Gateway -> Backoffice API -> User Service)
 */
export const fetchBackofficeUsers = async (role = '') => {
  const qs = role ? `?role=${encodeURIComponent(role)}` : '';
  const data = await requestBackoffice(`/users${qs}`);
  return Array.isArray(data) ? data : [];
};

export const registerBackofficeUser = async (userPayload) => {
  return requestBackoffice('/users/register', {
    method: 'POST',
    body: JSON.stringify(userPayload)
  });
};

export const updateBackofficeUser = async (id, userPayload) => {
  return requestBackoffice(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(userPayload)
  });
};

export const updateBackofficeUserStatus = async (id, status) => {
  return requestBackoffice(`/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
};

export const deleteBackofficeUser = async (id) => {
  return requestBackoffice(`/users/${id}`, {
    method: 'DELETE'
  });
};

/**
 * BFF Enrollments (Gateway -> Backoffice API -> Enrollment Service)
 */
export const fetchBackofficeEnrollments = async () => {
  const data = await requestBackoffice('/enrollments');
  return Array.isArray(data) ? data : [];
};

/**
 * Unified Admin Analytics & Reports BFF
 * Architecture flow: Admin UI -> API Gateway (:8087) -> Backoffice API (:8086)
 *   -> User + Course + Activity + Enrollment + Progress Tracking Services
 */
export const fetchAdminAnalyticsReports = async () => {
  return requestBackoffice('/analytics-reports/admin');
};

export const fetchBackofficeProgressOverview = async () => {
  return requestBackoffice('/analytics-reports/progress/overview');
};

export const downloadAdminReportCsvFromBackoffice = async (type = 'summary') => {
  const token = localStorage.getItem('access_token');
  const validToken = isJwtToken(token) ? token : null;
  const headers = validToken ? { Authorization: `Bearer ${validToken}` } : {};
  const qs = `?type=${encodeURIComponent(type)}`;
  const urls = [
    `${GATEWAY_URL}/api/v1/backoffice/analytics-reports/admin/export${qs}`,
    `${BACKOFFICE_URL}/api/v1/backoffice/analytics-reports/admin/export${qs}`
  ];

  for (const url of urls) {
    try {
      let res = await fetch(url, { headers });
      if (res.status === 401 && headers.Authorization) {
        res = await fetch(url);
      }
      if (res.ok) {
        return await res.text();
      }
    } catch {
      // Try next route
    }
  }
  return null;
};

/**
 * Admin Notification Hub BFF
 * Architecture flow: Admin UI -> API Gateway (:8087) -> Backoffice API (:8086)
 *   -> Notification Service (:8093) + User Service (:8081)
 */
export const fetchAdminNotificationHub = async () => {
  return requestBackoffice('/notifications');
};

export const sendAdminNotificationBroadcast = async (payload) => {
  const sent = await requestBackoffice('/notifications/broadcast', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  broadcastCourseChange('NOTIFICATION_SENT', sent);
  return sent;
};

export const toggleAdminNotificationAutomation = async (id, enabled) => {
  return requestBackoffice(`/notifications/automations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ enabled })
  });
};

export const downloadAdminNotificationLogsCsv = async () => {
  const token = localStorage.getItem('access_token');
  const validToken = isJwtToken(token) ? token : null;
  const headers = validToken ? { Authorization: `Bearer ${validToken}` } : {};
  const urls = [
    `${GATEWAY_URL}/api/v1/backoffice/notifications/export`,
    `${BACKOFFICE_URL}/api/v1/backoffice/notifications/export`
  ];

  for (const url of urls) {
    try {
      let res = await fetch(url, { headers });
      if (res.status === 401 && headers.Authorization) {
        res = await fetch(url);
      }
      if (res.ok) {
        return await res.text();
      }
    } catch {
      // Try next route
    }
  }
  return null;
};
