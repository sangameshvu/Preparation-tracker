import type { AccessRequestRecord, AccessRequestStatus } from '../types';

export const MAIN_ADMIN_EMAIL = 'sangameshvu136@gmail.com';
export const MAIN_ADMIN_PASSWORD = 'Nutankumar136@*';

const LOCAL_REQUESTS_KEY = 'cat2027_access_requests_v1';

interface LocalAccessRecord extends AccessRequestRecord {
  password?: string;
}

const ENDPOINTS = [
  '/.netlify/functions/access-management',
  '/api/access-management'
];

export function isMainAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === MAIN_ADMIN_EMAIL);
}

function readLocalRequests(): LocalAccessRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRequests(records: LocalAccessRecord[]): void {
  try {
    localStorage.setItem(LOCAL_REQUESTS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota issues
  }
}

async function callAccessEndpoint(
  queryOrEmpty: string,
  options: RequestInit = {}
): Promise<Response | null> {
  for (const base of ENDPOINTS) {
    try {
      const fullUrl = base + (queryOrEmpty.startsWith('?') ? queryOrEmpty : '');
      const res = await fetch(fullUrl, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        return res;
      }
    } catch {
      // Try next endpoint or fall back to local registry
    }
  }
  return null;
}

export async function submitSignupAccessRequest(
  displayName: string,
  email: string,
  password: string
): Promise<{
  success: boolean;
  status?: AccessRequestStatus;
  request?: AccessRequestRecord;
  error?: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = displayName.trim();

  // Try remote serverless store first (enables cross-device admin approval)
  const remoteRes = await callAccessEndpoint('', {
    method: 'POST',
    body: JSON.stringify({
      action: 'request_signup',
      displayName: cleanName,
      email: cleanEmail,
      password
    })
  });

  if (remoteRes) {
    const data = await remoteRes.json();
    if (data.success && data.request) {
      // Mirror without overwriting server status
      const local = readLocalRequests().filter((r) => r.email.toLowerCase() !== cleanEmail);
      local.unshift({ ...data.request, password });
      writeLocalRequests(local);
    }
    return data;
  }

  // Fallback for offline local dev (without Netlify Functions)
  const records = readLocalRequests();
  const idx = records.findIndex((r) => r.email.toLowerCase() === cleanEmail);
  const now = new Date().toISOString();

  if (idx !== -1 && records[idx].status === 'approved') {
    return {
      success: false,
      status: 'approved',
      error: 'An approved account with this email already exists. Please sign in.'
    };
  }

  const record: LocalAccessRecord =
    idx !== -1
      ? {
          ...records[idx],
          displayName: cleanName,
          password,
          status: 'pending',
          requestedAt: now,
          updatedAt: now,
          reviewedAt: null,
          reviewedBy: null,
          rejectionReason: null
        }
      : {
          id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          displayName: cleanName,
          email: cleanEmail,
          password,
          status: 'pending',
          requestedAt: now,
          updatedAt: now,
          reviewedAt: null,
          reviewedBy: null,
          rejectionReason: null
        };

  if (idx !== -1) {
    records[idx] = record;
  } else {
    records.unshift(record);
  }
  writeLocalRequests(records);

  return {
    success: true,
    status: 'pending',
    request: {
      id: record.id,
      displayName: record.displayName,
      email: record.email,
      status: record.status,
      requestedAt: record.requestedAt,
      updatedAt: record.updatedAt,
      reviewedAt: record.reviewedAt,
      reviewedBy: record.reviewedBy,
      rejectionReason: record.rejectionReason
    }
  };
}

export async function verifyRemoteLoginAccess(
  email: string,
  password: string
): Promise<{
  success: boolean;
  status?: AccessRequestStatus;
  notFound?: boolean;
  isMainAdmin?: boolean;
  user?: {
    id: string;
    email: string;
    displayName: string;
    isAdmin: boolean;
    isMainAdmin: boolean;
  };
  rejectionReason?: string | null;
  error?: string;
  offline?: boolean;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const remoteRes = await callAccessEndpoint('', {
    method: 'POST',
    body: JSON.stringify({
      action: 'verify_login',
      email: cleanEmail,
      password
    })
  });

  if (remoteRes) {
    return await remoteRes.json();
  }

  // Offline local fallback
  if (cleanEmail === MAIN_ADMIN_EMAIL) {
    if (password === MAIN_ADMIN_PASSWORD) {
      return {
        success: true,
        status: 'approved',
        isMainAdmin: true,
        user: {
          id: 'user-main-admin',
          email: MAIN_ADMIN_EMAIL,
          displayName: 'Sangamesh V U',
          isAdmin: true,
          isMainAdmin: true
        }
      };
    }
    return { success: false, error: 'Invalid email or password' };
  }

  const local = readLocalRequests();
  const found = local.find((r) => r.email.toLowerCase() === cleanEmail);
  if (!found) {
    return { success: false, notFound: true, offline: true };
  }
  if (found.password && found.password !== password) {
    return { success: false, error: 'Invalid email or password. Please verify your credentials.' };
  }
  if (found.status === 'pending') {
    return {
      success: false,
      status: 'pending',
      error: 'Your signup request is still pending Main Admin approval.'
    };
  }
  if (found.status === 'rejected') {
    return {
      success: false,
      status: 'rejected',
      rejectionReason: found.rejectionReason,
      error: 'Your access request was rejected by the Main Admin.'
    };
  }

  return {
    success: true,
    status: 'approved',
    isMainAdmin: false,
    user: {
      id: found.id,
      email: found.email,
      displayName: found.displayName,
      isAdmin: false,
      isMainAdmin: false
    }
  };
}

export async function checkEmailAccessStatus(
  email: string
): Promise<{
  success: boolean;
  status: AccessRequestStatus | 'not_found';
  request?: AccessRequestRecord;
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { success: false, status: 'not_found' };

  const remoteRes = await callAccessEndpoint(
    `?action=check_status&email=${encodeURIComponent(cleanEmail)}`
  );
  if (remoteRes) {
    return await remoteRes.json();
  }

  if (cleanEmail === MAIN_ADMIN_EMAIL) {
    return { success: true, status: 'approved' };
  }

  const found = readLocalRequests().find((r) => r.email.toLowerCase() === cleanEmail);
  if (!found) return { success: true, status: 'not_found' };
  return {
    success: true,
    status: found.status,
    request: found
  };
}

export async function fetchAccessRequestsAsAdmin(
  adminEmail: string,
  adminPassword: string
): Promise<{
  success: boolean;
  requests: AccessRequestRecord[];
  error?: string;
}> {
  if (!isMainAdminEmail(adminEmail) || adminPassword !== MAIN_ADMIN_PASSWORD) {
    return {
      success: false,
      requests: [],
      error: 'Unauthorized: Only Main Admin (sangameshvu136@gmail.com) can access Access Management.'
    };
  }

  const remoteRes = await callAccessEndpoint('?action=list_requests', {
    method: 'GET',
    headers: {
      'x-admin-email': adminEmail.trim().toLowerCase(),
      'x-admin-password': adminPassword
    }
  });

  if (remoteRes) {
    const data = await remoteRes.json();
    if (data.success && Array.isArray(data.requests)) {
      return { success: true, requests: data.requests };
    }
    return { success: false, requests: [], error: data.error };
  }

  // Fallback for offline local dev
  const local = readLocalRequests().map(({ password: _pw, ...rest }) => rest);
  return { success: true, requests: local };
}

export async function reviewAccessRequestAsAdmin(
  adminEmail: string,
  adminPassword: string,
  requestId: string,
  decision: 'approved' | 'rejected',
  rejectionReason?: string
): Promise<{
  success: boolean;
  request?: AccessRequestRecord;
  error?: string;
}> {
  if (!isMainAdminEmail(adminEmail) || adminPassword !== MAIN_ADMIN_PASSWORD) {
    return {
      success: false,
      error: 'Unauthorized: Only Main Admin (sangameshvu136@gmail.com) can approve or reject requests.'
    };
  }

  const remoteRes = await callAccessEndpoint('', {
    method: 'POST',
    headers: {
      'x-admin-email': adminEmail.trim().toLowerCase(),
      'x-admin-password': adminPassword
    },
    body: JSON.stringify({
      action: 'review_request',
      requestId,
      decision,
      rejectionReason
    })
  });

  if (remoteRes) {
    const data = await remoteRes.json();
    if (data.success && data.request) {
      const local = readLocalRequests();
      const idx = local.findIndex((r) => r.id === requestId);
      if (idx !== -1) {
        local[idx] = { ...local[idx], ...data.request };
        writeLocalRequests(local);
      }
    }
    return data;
  }

  // Offline local fallback
  const local = readLocalRequests();
  const idx = local.findIndex((r) => r.id === requestId);
  if (idx === -1) return { success: false, error: 'Signup request not found' };

  const now = new Date().toISOString();
  local[idx] = {
    ...local[idx],
    status: decision,
    updatedAt: now,
    reviewedAt: now,
    reviewedBy: MAIN_ADMIN_EMAIL,
    rejectionReason: decision === 'rejected' ? rejectionReason || null : null
  };
  writeLocalRequests(local);
  const { password: _pw, ...sanitized } = local[idx];
  return { success: true, request: sanitized };
}

export async function deleteAccessRequestAsAdmin(
  adminEmail: string,
  adminPassword: string,
  requestId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isMainAdminEmail(adminEmail) || adminPassword !== MAIN_ADMIN_PASSWORD) {
    return { success: false, error: 'Unauthorized: Main Admin only.' };
  }

  const remoteRes = await callAccessEndpoint('', {
    method: 'POST',
    headers: {
      'x-admin-email': adminEmail.trim().toLowerCase(),
      'x-admin-password': adminPassword
    },
    body: JSON.stringify({
      action: 'delete_request',
      requestId
    })
  });

  const local = readLocalRequests().filter((r) => r.id !== requestId);
  writeLocalRequests(local);

  if (remoteRes) {
    return await remoteRes.json();
  }
  return { success: true };
}
