/**
 * creatorManagementService.js
 * Admin API service for Content Creator approval, review, and provisioning
 * Routed via API Gateway (:8087) -> Backoffice API (:8086) -> User Service (:8081)
 */

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || 'http://localhost:8087';
const BACKOFFICE_URL = import.meta.env.VITE_BACKOFFICE_URL || 'http://localhost:8086';

function isValidJwt(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (payload && typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now() + 15000) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function buildAuthHeaders(extra = {}) {
  const token = localStorage.getItem('access_token');
  const validJwt = isValidJwt(token);
  return {
    Accept: 'application/json',
    ...(validJwt ? { Authorization: `Bearer ${token}` } : {}),
    ...extra
  };
}

/**
 * Fetch all live content creators via API Gateway (:8087) -> Backoffice API (:8086) -> User Service (:8081)
 */
export async function getCreators() {
  const endpoints = [
    `${GATEWAY_URL}/api/v1/backoffice/users?role=CONTENT_CREATOR`,
    `${BACKOFFICE_URL}/api/v1/backoffice/users?role=CONTENT_CREATOR`
  ];

  let lastError = null;
  for (const url of endpoints) {
    try {
      let resp = await fetch(url, { headers: buildAuthHeaders() });
      if (resp.status === 401) {
        resp = await fetch(url, { headers: { Accept: 'application/json' } });
      }
      if (resp.ok) {
        const raw = await resp.json();
        const data = Array.isArray(raw)
          ? raw
          : raw && Array.isArray(raw.data)
          ? raw.data
          : [];
        return data;
      }
      const errJson = await resp.json().catch(() => null);
      lastError = new Error(errJson?.message || `Failed to load creators (${resp.status})`);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Could not reach Backoffice API to load content creators.');
}

/**
 * Update a Content Creator's account status (ACTIVE, SUSPENDED, PENDING_VERIFICATION, INACTIVE)
 * via API Gateway (:8087) -> Backoffice API (:8086) -> User Service (:8081)
 */
export async function updateCreatorStatus(creatorId, newStatus) {
  const endpoints = [
    `${GATEWAY_URL}/api/v1/backoffice/users/${creatorId}/status`,
    `${BACKOFFICE_URL}/api/v1/backoffice/users/${creatorId}/status`
  ];

  let lastError = null;
  for (const url of endpoints) {
    try {
      let resp = await fetch(url, {
        method: 'PATCH',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status: newStatus })
      });
      if (resp.status === 401) {
        resp = await fetch(url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        });
      }
      if (resp.ok) {
        const json = await resp.json().catch(() => ({}));
        return { success: true, status: newStatus, data: json?.data ?? json };
      }
      const errJson = await resp.json().catch(() => null);
      lastError = new Error(errJson?.message || `Status update failed (${resp.status})`);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Could not update creator status via Backoffice API.');
}

/**
 * Directly provision and register a Content Creator by Admin
 * via API Gateway (:8087) -> Backoffice API (:8086) -> User Service (:8081)
 */
export async function addCreatorDirectly(creatorData) {
  const cleanEmail = creatorData.email.trim().toLowerCase();
  const payload = {
    firstName: creatorData.firstName.trim(),
    lastName: creatorData.lastName.trim(),
    username: creatorData.username?.trim() || cleanEmail.split('@')[0],
    email: cleanEmail,
    password: creatorData.password || 'Creator@123',
    contactNumber: creatorData.contactNumber?.trim() || '0770000000',
    role: 'CONTENT_CREATOR',
    accountStatus: 'ACTIVE',
    qualifications: creatorData.qualifications || '',
    experienceYears: creatorData.experienceYears ? parseInt(creatorData.experienceYears, 10) : 3,
    preferredSubjects: creatorData.preferredSubjects || '',
    skills: creatorData.skills || '',
    portfolioUrl: creatorData.portfolioUrl || '',
    bio: creatorData.bio || ''
  };

  const endpoints = [
    `${GATEWAY_URL}/api/v1/backoffice/users/register`,
    `${BACKOFFICE_URL}/api/v1/backoffice/users/register`
  ];

  let lastError = null;
  for (const url of endpoints) {
    try {
      let resp = await fetch(url, {
        method: 'POST',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      if (resp.status === 401) {
        resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      if (resp.ok) {
        const body = await resp.json().catch(() => ({}));
        return body.user || body.data || body;
      }
      const errJson = await resp.json().catch(() => null);
      const msg = errJson?.message || `Failed to provision creator (${resp.status})`;
      if (resp.status < 500) {
        throw new Error(msg);
      }
      lastError = new Error(msg);
    } catch (err) {
      if (err.message && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
        throw err;
      }
      lastError = err;
    }
  }

  throw lastError || new Error('Could not reach Backoffice API to add content creator.');
}

export default {
  getCreators,
  updateCreatorStatus,
  addCreatorDirectly
};
