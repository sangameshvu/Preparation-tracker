import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/functions';

const MAIN_ADMIN_EMAIL = 'sangameshvu136@gmail.com';
const MAIN_ADMIN_PASSWORD = 'Nutankumar136@*';
const LEGACY_SEEDED_EMAIL = 'sangamesh.vu@gmail.com';
const LEGACY_SEEDED_ID = 'user-sangamesh-vu';
const LEGACY_SEEDED_NAME = 'Sangamesh V U';
const LEGACY_SEEDED_PASSWORD = 'Sangamesh.vu@';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Email, X-Admin-Password',
  'Content-Type': 'application/json'
};

interface StoredAccessRecord {
  id: string;
  displayName: string;
  email: string;
  password: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  updatedAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string | null;
}

function sanitizeRecord(r: StoredAccessRecord) {
  return {
    id: r.id,
    displayName: r.displayName,
    email: r.email,
    status: r.status,
    requestedAt: r.requestedAt,
    updatedAt: r.updatedAt,
    reviewedAt: r.reviewedAt,
    reviewedBy: r.reviewedBy,
    rejectionReason: r.rejectionReason
  };
}

function isAuthorizedMainAdmin(req: Request, body?: any): boolean {
  const headerEmail = (req.headers.get('x-admin-email') || body?.adminEmail || '').trim().toLowerCase();
  const headerPassword = req.headers.get('x-admin-password') || body?.adminPassword || '';
  return headerEmail === MAIN_ADMIN_EMAIL && headerPassword === MAIN_ADMIN_PASSWORD;
}

export default async (req: Request, _context: Context) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const store = getStore('access-management');

    const getAllRecords = async (): Promise<StoredAccessRecord[]> => {
      const data = (await store.get('requests', { type: 'json' })) as StoredAccessRecord[] | null;
      return Array.isArray(data) ? data : [];
    };

    const saveAllRecords = async (records: StoredAccessRecord[]) => {
      await store.setJSON('requests', records);
    };

    /**
     * Ensures every existing authorized account (including legacy Sangamesh profile
     * and any registered vaults) is tracked inside access-management records so the
     * Main Admin sees all users with access and can revoke/restore anyone.
     */
    const ensureAuthorizedProfilesTracked = async (records: StoredAccessRecord[]): Promise<StoredAccessRecord[]> => {
      let modified = false;
      const next = [...records];
      const byEmail = new Set(next.map((r) => r.email.trim().toLowerCase()));
      const now = new Date().toISOString();

      // 1. Ensure legacy seeded user (sangamesh.vu@gmail.com) is represented
      if (!byEmail.has(LEGACY_SEEDED_EMAIL)) {
        next.push({
          id: LEGACY_SEEDED_ID,
          displayName: LEGACY_SEEDED_NAME,
          email: LEGACY_SEEDED_EMAIL,
          password: LEGACY_SEEDED_PASSWORD,
          status: 'approved',
          requestedAt: now,
          updatedAt: now,
          reviewedAt: now,
          reviewedBy: MAIN_ADMIN_EMAIL,
          rejectionReason: null
        });
        byEmail.add(LEGACY_SEEDED_EMAIL);
        modified = true;
      }

      // 2. Include any non-admin registered profile from user-vaults index
      try {
        const vaultStore = getStore('user-vaults');
        const registered = (await vaultStore.get('registered-profiles', { type: 'json' })) as any[] | null;
        if (Array.isArray(registered)) {
          for (const p of registered) {
            const pEmail = String(p?.email || '').trim().toLowerCase();
            if (!pEmail || pEmail === MAIN_ADMIN_EMAIL || p?.id === 'user-guest') continue;
            if (byEmail.has(pEmail)) continue;

            let storedPassword = '';
            try {
              const userVault = (await vaultStore.get(p.id || `email_${pEmail}`, { type: 'json' })) as any;
              storedPassword = String(userVault?.profile?.password || '');
            } catch {
              // ignore individual vault read error
            }

            next.push({
              id: String(p.id || `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`),
              displayName: String(p.displayName || 'CAT Aspirant'),
              email: pEmail,
              password: storedPassword || 'changeme',
              status: 'approved',
              requestedAt: String(p.lastSyncedAt || now),
              updatedAt: now,
              reviewedAt: String(p.lastSyncedAt || now),
              reviewedBy: MAIN_ADMIN_EMAIL,
              rejectionReason: null
            });
            byEmail.add(pEmail);
            modified = true;
          }
        }
      } catch (syncErr) {
        console.warn('Could not inspect registered-profiles during Access Management sync:', syncErr);
      }

      if (modified) {
        await saveAllRecords(next);
      }
      return next;
    };

    if (req.method === 'GET') {
      const action = url.searchParams.get('action') || 'check_status';

      // Public status check for a single email (no password or user list leaked)
      if (action === 'check_status') {
        const email = (url.searchParams.get('email') || '').trim().toLowerCase();
        if (!email) {
          return new Response(
            JSON.stringify({ success: false, error: 'Email is required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        if (email === MAIN_ADMIN_EMAIL) {
          return new Response(
            JSON.stringify({ success: true, status: 'approved', isMainAdmin: true }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        const records = await getAllRecords();
        const found = records.find((r) => r.email.toLowerCase() === email);
        if (!found) {
          return new Response(
            JSON.stringify({ success: true, status: 'not_found' }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        return new Response(
          JSON.stringify({
            success: true,
            status: found.status,
            request: sanitizeRecord(found)
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      // Main Admin only: list all signup requests
      if (action === 'list_requests') {
        if (!isAuthorizedMainAdmin(req)) {
          return new Response(
            JSON.stringify({
              success: false,
              error: 'Unauthorized: Access Management is restricted strictly to the Main Admin.'
            }),
            { status: 403, headers: CORS_HEADERS }
          );
        }

        const rawRecords = await getAllRecords();
        const records = await ensureAuthorizedProfilesTracked(rawRecords);
        const sorted = [...records].sort(
          (a, b) => new Date(b.updatedAt || b.requestedAt).getTime() - new Date(a.updatedAt || a.requestedAt).getTime()
        );
        const sanitized = sorted.map(sanitizeRecord);

        return new Response(
          JSON.stringify({
            success: true,
            requests: sanitized,
            counts: {
              pending: sanitized.filter((r) => r.status === 'pending').length,
              approved: sanitized.filter((r) => r.status === 'approved').length,
              rejected: sanitized.filter((r) => r.status === 'rejected').length,
              total: sanitized.length
            }
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      return new Response(
        JSON.stringify({ success: false, error: 'Unknown GET action' }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const action = body?.action;

      // 1. Submit signup request -> creates/updates pending request for Main Admin review
      if (action === 'request_signup') {
        const displayName = String(body.displayName || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!displayName) {
          return new Response(
            JSON.stringify({ success: false, error: 'Display name is required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }
        if (!email || !email.includes('@')) {
          return new Response(
            JSON.stringify({ success: false, error: 'Valid email address is required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }
        if (!password || password.length < 4) {
          return new Response(
            JSON.stringify({ success: false, error: 'Password must be at least 4 characters long' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }
        if (email === MAIN_ADMIN_EMAIL || email === LEGACY_SEEDED_EMAIL) {
          return new Response(
            JSON.stringify({ success: false, error: 'This email is already registered. Please sign in.' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const records = await getAllRecords();
        const existingIndex = records.findIndex((r) => r.email.toLowerCase() === email);
        const now = new Date().toISOString();

        if (existingIndex !== -1) {
          const existing = records[existingIndex];
          if (existing.status === 'approved') {
            return new Response(
              JSON.stringify({
                success: false,
                status: 'approved',
                error: 'An approved account with this email already exists. Please sign in.'
              }),
              { status: 200, headers: CORS_HEADERS }
            );
          }

          // Re-submit or update pending/rejected request to pending
          const updated: StoredAccessRecord = {
            ...existing,
            displayName,
            password,
            status: 'pending',
            requestedAt: now,
            updatedAt: now,
            reviewedAt: null,
            reviewedBy: null,
            rejectionReason: null
          };
          records[existingIndex] = updated;
          await saveAllRecords(records);

          return new Response(
            JSON.stringify({
              success: true,
              status: 'pending',
              message: 'Signup request sent to Admin Access Management for approval.',
              request: sanitizeRecord(updated)
            }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        const newRecord: StoredAccessRecord = {
          id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          displayName,
          email,
          password,
          status: 'pending',
          requestedAt: now,
          updatedAt: now,
          reviewedAt: null,
          reviewedBy: null,
          rejectionReason: null
        };

        records.push(newRecord);
        await saveAllRecords(records);

        return new Response(
          JSON.stringify({
            success: true,
            status: 'pending',
            message: 'Signup request sent to Admin Access Management for approval.',
            request: sanitizeRecord(newRecord)
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      // 2. Verify login credentials & approval status
      if (action === 'verify_login') {
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!email || !password) {
          return new Response(
            JSON.stringify({ success: false, error: 'Email and password are required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        if (email === MAIN_ADMIN_EMAIL) {
          if (password === MAIN_ADMIN_PASSWORD) {
            return new Response(
              JSON.stringify({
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
              }),
              { status: 200, headers: CORS_HEADERS }
            );
          }
          return new Response(
            JSON.stringify({ success: false, error: 'Invalid email or password' }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        const records = await ensureAuthorizedProfilesTracked(await getAllRecords());
        const found = records.find((r) => r.email.toLowerCase() === email);

        if (!found) {
          return new Response(
            JSON.stringify({
              success: false,
              notFound: true,
              error: 'Account not found. Please sign up to request access.'
            }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        if (found.status === 'pending') {
          return new Response(
            JSON.stringify({
              success: false,
              status: 'pending',
              error: 'Your signup request is still pending Main Admin approval.'
            }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        if (found.status === 'rejected') {
          return new Response(
            JSON.stringify({
              success: false,
              status: 'rejected',
              rejectionReason: found.rejectionReason,
              error: 'Your access was revoked or rejected by the Main Admin.'
            }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        if (found.password !== password) {
          return new Response(
            JSON.stringify({
              success: false,
              error: 'Invalid email or password. Please verify your credentials.'
            }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        return new Response(
          JSON.stringify({
            success: true,
            status: 'approved',
            isMainAdmin: false,
            user: {
              id: found.id,
              email: found.email,
              displayName: found.displayName,
              isAdmin: false,
              isMainAdmin: false,
              approvedAt: found.reviewedAt
            }
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      // 3. Main Admin only: approve or reject a signup request
      if (action === 'review_request') {
        if (!isAuthorizedMainAdmin(req, body)) {
          return new Response(
            JSON.stringify({
              success: false,
              error: 'Unauthorized: Only Main Admin (sangameshvu136@gmail.com) can approve or reject requests.'
            }),
            { status: 403, headers: CORS_HEADERS }
          );
        }

        const requestId = String(body.requestId || '');
        const decision = body.decision as 'approved' | 'rejected';
        const rejectionReason = body.rejectionReason ? String(body.rejectionReason).trim() : null;

        if (!requestId || (decision !== 'approved' && decision !== 'rejected')) {
          return new Response(
            JSON.stringify({ success: false, error: 'Valid requestId and decision (approved|rejected) are required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const records = await getAllRecords();
        const idx = records.findIndex((r) => r.id === requestId);
        if (idx === -1) {
          return new Response(
            JSON.stringify({ success: false, error: 'Signup request not found' }),
            { status: 404, headers: CORS_HEADERS }
          );
        }

        const now = new Date().toISOString();
        records[idx] = {
          ...records[idx],
          status: decision,
          updatedAt: now,
          reviewedAt: now,
          reviewedBy: MAIN_ADMIN_EMAIL,
          rejectionReason: decision === 'rejected' ? rejectionReason : null
        };

        await saveAllRecords(records);

        return new Response(
          JSON.stringify({
            success: true,
            request: sanitizeRecord(records[idx]),
            message:
              decision === 'approved'
                ? `Approved access for ${records[idx].email}.`
                : `Rejected access for ${records[idx].email}.`
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      // 4. Main Admin only: delete request record
      if (action === 'delete_request') {
        if (!isAuthorizedMainAdmin(req, body)) {
          return new Response(
            JSON.stringify({ success: false, error: 'Unauthorized: Main Admin only.' }),
            { status: 403, headers: CORS_HEADERS }
          );
        }

        const requestId = String(body.requestId || '');
        const records = await getAllRecords();
        const filtered = records.filter((r) => r.id !== requestId);
        await saveAllRecords(filtered);

        return new Response(
          JSON.stringify({ success: true, deletedId: requestId }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      return new Response(
        JSON.stringify({ success: false, error: `Unknown POST action: ${action}` }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: `Method ${req.method} not allowed` }),
      { status: 405, headers: CORS_HEADERS }
    );
  } catch (error: any) {
    console.error('Error in access-management function:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Internal Server Error in access management'
      }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
};
