/**
 * Community Service: Friends search by User ID, daily progress sharing, and 1-on-1 chat.
 * Backed by Netlify Functions + Blobs with resilient local cache fallback.
 */

export interface CommunityUserSummary {
  userId: string;
  displayName: string;
  targetYear: number;
  todayDate: string;
  dailyGoalsDone: number;
  dailyGoalsTotal: number;
  aeonDoneToday: boolean;
  vocabReviewedToday: number;
  puzzleDoneToday: boolean;
  speedMathDoneToday: boolean;
  todayStudyMinutes: number;
  streakDays: number;
  updatedAt: string;
  isFriend?: boolean;
}

export interface CommunityMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

const COMMUNITY_ENDPOINTS = ['/.netlify/functions/community', '/api/community'];

async function callCommunityApi(queryOrBody: string, options: RequestInit = {}): Promise<any> {
  let lastError: any = null;
  for (const base of COMMUNITY_ENDPOINTS) {
    try {
      const url = base + (queryOrBody.startsWith('?') ? queryOrBody : '');
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        return await res.json();
      }
      if (res.ok) {
        return { success: true };
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Community service unreachable');
}

export async function publishDailyProgressSnapshot(summary: CommunityUserSummary): Promise<void> {
  if (!summary.userId || summary.userId === 'user-guest') return;
  try {
    await callCommunityApi('', {
      method: 'POST',
      body: JSON.stringify({ action: 'publish_progress', summary })
    });
  } catch {
    // Non-blocking best-effort sync
  }
}

export async function searchUsersByUserId(
  query: string,
  requesterId: string
): Promise<{ success: boolean; results: CommunityUserSummary[]; error?: string }> {
  try {
    const params = new URLSearchParams({
      action: 'search',
      query: query.trim(),
      requesterId: requesterId.trim()
    });
    const data = await callCommunityApi(`?${params.toString()}`);
    if (data?.success) {
      return { success: true, results: Array.isArray(data.results) ? data.results : [] };
    }
    return { success: false, results: [], error: data?.error || 'Search failed' };
  } catch (e: any) {
    return { success: false, results: [], error: e.message || 'Offline' };
  }
}

export async function fetchCommunityFriends(
  userId: string
): Promise<{ success: boolean; friends: CommunityUserSummary[]; error?: string }> {
  const cacheKey = `cat2027_community_friends_${userId}`;
  try {
    const params = new URLSearchParams({ action: 'get_friends', userId });
    const data = await callCommunityApi(`?${params.toString()}`);
    if (data?.success && Array.isArray(data.friends)) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data.friends));
      } catch {
        // ignore storage quota
      }
      return { success: true, friends: data.friends };
    }
    return { success: false, friends: [], error: data?.error };
  } catch (e: any) {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return { success: true, friends: JSON.parse(cached) };
    } catch {
      // ignore
    }
    return { success: false, friends: [], error: e.message || 'Offline' };
  }
}

export async function addCommunityFriend(
  userId: string,
  friendId: string
): Promise<{ success: boolean; friend?: CommunityUserSummary; error?: string }> {
  try {
    const data = await callCommunityApi('', {
      method: 'POST',
      body: JSON.stringify({ action: 'add_friend', userId, friendId })
    });
    if (data?.success && data.friend) {
      return { success: true, friend: data.friend };
    }
    return { success: false, error: data?.error || 'Could not add friend' };
  } catch (e: any) {
    return { success: false, error: e.message || 'Network error' };
  }
}

export async function removeCommunityFriend(
  userId: string,
  friendId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const data = await callCommunityApi('', {
      method: 'POST',
      body: JSON.stringify({ action: 'remove_friend', userId, friendId })
    });
    return { success: Boolean(data?.success), error: data?.error };
  } catch (e: any) {
    return { success: false, error: e.message || 'Network error' };
  }
}

export async function fetchChatMessages(
  userId: string,
  friendId: string
): Promise<{ success: boolean; messages: CommunityMessage[]; error?: string }> {
  const pairKey = [userId, friendId].sort().join('__');
  const cacheKey = `cat2027_community_chat_${pairKey}`;
  try {
    const params = new URLSearchParams({ action: 'get_messages', userId, friendId });
    const data = await callCommunityApi(`?${params.toString()}`);
    if (data?.success && Array.isArray(data.messages)) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data.messages));
      } catch {
        // ignore
      }
      return { success: true, messages: data.messages };
    }
    return { success: false, messages: [], error: data?.error };
  } catch (e: any) {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return { success: true, messages: JSON.parse(cached) };
    } catch {
      // ignore
    }
    return { success: false, messages: [], error: e.message || 'Offline' };
  }
}

export async function sendChatMessage(
  senderId: string,
  senderName: string,
  friendId: string,
  text: string
): Promise<{ success: boolean; message?: CommunityMessage; messages?: CommunityMessage[]; error?: string }> {
  try {
    const data = await callCommunityApi('', {
      method: 'POST',
      body: JSON.stringify({ action: 'send_message', senderId, senderName, friendId, text })
    });
    if (data?.success) {
      return {
        success: true,
        message: data.message,
        messages: Array.isArray(data.messages) ? data.messages : undefined
      };
    }
    return { success: false, error: data?.error || 'Message failed' };
  } catch (e: any) {
    return { success: false, error: e.message || 'Network error' };
  }
}
