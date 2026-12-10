import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/functions';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json'
};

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
}

export interface CommunityMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

interface DirectoryEntry {
  userId: string;
  displayName: string;
  targetYear?: number;
  updatedAt?: string;
}

const BUILTIN_USERS: DirectoryEntry[] = [
  { userId: 'user-sangamesh-vu', displayName: 'Sangamesh V U', targetYear: 2027 },
  { userId: 'user-main-admin', displayName: 'Sangamesh V U (Admin)', targetYear: 2027 }
];

function getTodayUtcDateStr(): string {
  // IST (+05:30) date string matches target user timezone cleanly
  const now = new Date(Date.now() + 330 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

function summarizeFromVault(userId: string, displayName: string, vault: any): CommunityUserSummary {
  const todayStr = getTodayUtcDateStr();
  const goals = Array.isArray(vault?.dailyGoals)
    ? vault.dailyGoals.filter((g: any) => g?.date === todayStr)
    : [];
  const dailyGoalsTotal = goals.length;
  const dailyGoalsDone = goals.filter((g: any) => Boolean(g?.completed)).length;

  const aeonDates: string[] = Array.isArray(vault?.aeonHabit?.completedDates)
    ? vault.aeonHabit.completedDates
    : [];
  const puzzleDates: string[] = Array.isArray(vault?.puzzleHabit?.completedDates)
    ? vault.puzzleHabit.completedDates
    : [];
  const speedMathDates: string[] = Array.isArray(vault?.speedMathHabit?.completedDates)
    ? vault.speedMathHabit.completedDates
    : [];

  const activities = Array.isArray(vault?.activities) ? vault.activities : [];
  const todayStudyMinutes = activities
    .filter((a: any) => a?.date === todayStr && Number(a?.durationMinutes) > 0)
    .reduce((sum: number, a: any) => sum + Number(a.durationMinutes || 0), 0);

  const vocabProgress = vault?.vocabProgress;
  const todayVocabSession = vocabProgress?.sessionsHistory?.[todayStr];
  const vocabReviewedToday = todayVocabSession
    ? Object.keys(todayVocabSession.wordReviews || {}).length +
      Object.keys(todayVocabSession.rootReviews || {}).length
    : 0;

  const streakDays = Math.max(
    Number(vault?.aeonHabit?.streak || 0),
    Number(vault?.puzzleHabit?.streak || 0),
    Number(vault?.speedMathHabit?.streak || 0),
    Number(vocabProgress?.currentStreak || 0)
  );

  return {
    userId,
    displayName: vault?.profile?.displayName || displayName || 'CAT Aspirant',
    targetYear: Number(vault?.profile?.catTargetYear || vault?.profile?.targetYear || 2027),
    todayDate: todayStr,
    dailyGoalsDone,
    dailyGoalsTotal,
    aeonDoneToday: aeonDates.includes(todayStr),
    vocabReviewedToday,
    puzzleDoneToday: puzzleDates.includes(todayStr),
    speedMathDoneToday: speedMathDates.includes(todayStr),
    todayStudyMinutes,
    streakDays,
    updatedAt: vault?.updatedAt || new Date().toISOString()
  };
}

function getChatKey(userA: string, userB: string): string {
  return `chat_${[userA.trim(), userB.trim()].sort().join('__')}`;
}

export default async (req: Request, _context: Context) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const communityStore = getStore('cat-community');
    const vaultStore = getStore('user-vaults');
    const accessStore = getStore('access-management');

    const getDirectoryMap = async (): Promise<Map<string, DirectoryEntry>> => {
      const map = new Map<string, DirectoryEntry>();
      for (const b of BUILTIN_USERS) {
        map.set(b.userId, b);
      }

      const [dirList, registeredProfiles, accessRecords] = await Promise.all([
        communityStore.get('directory', { type: 'json' }) as Promise<DirectoryEntry[] | null>,
        vaultStore.get('registered-profiles', { type: 'json' }) as Promise<any[] | null>,
        accessStore.get('requests', { type: 'json' }) as Promise<any[] | null>
      ]);

      if (Array.isArray(registeredProfiles)) {
        for (const p of registeredProfiles) {
          if (p?.id && p.id !== 'user-guest') {
            map.set(p.id, {
              userId: p.id,
              displayName: p.displayName || 'CAT Aspirant',
              updatedAt: p.lastSyncedAt
            });
          }
        }
      }

      if (Array.isArray(accessRecords)) {
        for (const r of accessRecords) {
          if (r?.status === 'approved' && r?.email) {
            // Check canonical userId pattern or existing vault
            const emailClean = String(r.email).trim().toLowerCase();
            const existingByEmail = Array.from(map.values()).find(
              (d) => d.displayName === r.displayName
            );
            if (!existingByEmail && r.userId) {
              map.set(r.userId, {
                userId: r.userId,
                displayName: r.displayName || 'CAT Aspirant'
              });
            }
            if (emailClean && !r.userId) {
              // Lookup email vault id if present
              const emailVault = (await vaultStore.get(`email_${emailClean}`, { type: 'json' })) as any;
              if (emailVault?.profile?.id && emailVault.profile.id !== 'user-guest') {
                map.set(emailVault.profile.id, {
                  userId: emailVault.profile.id,
                  displayName: emailVault.profile.displayName || r.displayName || 'CAT Aspirant',
                  targetYear: emailVault.profile.catTargetYear || emailVault.profile.targetYear
                });
              }
            }
          }
        }
      }

      if (Array.isArray(dirList)) {
        for (const d of dirList) {
          if (d?.userId && d.userId !== 'user-guest') {
            map.set(d.userId, { ...(map.get(d.userId) || {}), ...d });
          }
        }
      }

      return map;
    };

    const getSummaryForUser = async (
      targetUserId: string,
      fallbackName?: string
    ): Promise<CommunityUserSummary | null> => {
      if (!targetUserId || targetUserId === 'user-guest') return null;

      const [progressDoc, vaultDoc] = await Promise.all([
        communityStore.get(`progress_${targetUserId}`, { type: 'json' }) as Promise<CommunityUserSummary | null>,
        vaultStore.get(targetUserId, { type: 'json' }) as Promise<any>
      ]);

      const todayStr = getTodayUtcDateStr();

      if (progressDoc && progressDoc.todayDate === todayStr) {
        if (vaultDoc?.updatedAt && progressDoc.updatedAt && vaultDoc.updatedAt > progressDoc.updatedAt) {
          return summarizeFromVault(targetUserId, progressDoc.displayName, vaultDoc);
        }
        return progressDoc;
      }

      if (vaultDoc) {
        return summarizeFromVault(targetUserId, fallbackName || progressDoc?.displayName || 'CAT Aspirant', vaultDoc);
      }

      if (progressDoc) {
        // Carry displayName/streak safely even if date rolled over and user hasn't opened app today
        return {
          ...progressDoc,
          todayDate: todayStr,
          dailyGoalsDone: progressDoc.todayDate === todayStr ? progressDoc.dailyGoalsDone : 0,
          aeonDoneToday: progressDoc.todayDate === todayStr ? progressDoc.aeonDoneToday : false,
          vocabReviewedToday: progressDoc.todayDate === todayStr ? progressDoc.vocabReviewedToday : 0,
          puzzleDoneToday: progressDoc.todayDate === todayStr ? progressDoc.puzzleDoneToday : false,
          speedMathDoneToday: progressDoc.todayDate === todayStr ? progressDoc.speedMathDoneToday : false,
          todayStudyMinutes: progressDoc.todayDate === todayStr ? progressDoc.todayStudyMinutes : 0
        };
      }

      if (fallbackName) {
        return {
          userId: targetUserId,
          displayName: fallbackName,
          targetYear: 2027,
          todayDate: todayStr,
          dailyGoalsDone: 0,
          dailyGoalsTotal: 0,
          aeonDoneToday: false,
          vocabReviewedToday: 0,
          puzzleDoneToday: false,
          speedMathDoneToday: false,
          todayStudyMinutes: 0,
          streakDays: 0,
          updatedAt: new Date().toISOString()
        };
      }

      return null;
    };

    const getFriendsIds = async (userId: string): Promise<string[]> => {
      const data = (await communityStore.get(`friends_${userId}`, { type: 'json' })) as { friendIds?: string[] } | null;
      return Array.isArray(data?.friendIds) ? data!.friendIds : [];
    };

    const addFriendId = async (ownerId: string, friendId: string): Promise<string[]> => {
      const current = await getFriendsIds(ownerId);
      if (!current.includes(friendId) && ownerId !== friendId) {
        const next = [friendId, ...current];
        await communityStore.setJSON(`friends_${ownerId}`, { friendIds: next });
        return next;
      }
      return current;
    };

    if (req.method === 'GET') {
      const action = url.searchParams.get('action') || 'get_friends';
      const userId = (url.searchParams.get('userId') || '').trim();

      if (action === 'search') {
        const query = (url.searchParams.get('query') || '').trim().toLowerCase();
        const requesterId = (url.searchParams.get('requesterId') || userId).trim();

        if (!query || query.length < 2) {
          return new Response(
            JSON.stringify({ success: true, results: [] }),
            { status: 200, headers: CORS_HEADERS }
          );
        }

        const [dirMap, currentFriends] = await Promise.all([
          getDirectoryMap(),
          requesterId ? getFriendsIds(requesterId) : Promise.resolve([])
        ]);

        const matches = Array.from(dirMap.values())
          .filter((entry) => {
            if (entry.userId === 'user-guest') return false;
            if (requesterId && entry.userId === requesterId) return false;
            return entry.userId.toLowerCase().includes(query);
          })
          .sort((a, b) => {
            const aExact = a.userId.toLowerCase() === query ? 0 : 1;
            const bExact = b.userId.toLowerCase() === query ? 0 : 1;
            return aExact - bExact;
          })
          .slice(0, 10);

        // If user searched an exact userId that isn't indexed yet, still try direct vault lookup
        if (matches.length === 0 && !query.includes(' ') && query !== 'user-guest') {
          const rawQuery = (url.searchParams.get('query') || '').trim();
          const direct = await getSummaryForUser(rawQuery);
          if (direct && direct.userId !== requesterId) {
            return new Response(
              JSON.stringify({
                success: true,
                results: [{ ...direct, isFriend: currentFriends.includes(direct.userId) }]
              }),
              { status: 200, headers: CORS_HEADERS }
            );
          }
        }

        const summaries = await Promise.all(
          matches.map(async (m) => {
            const summary = await getSummaryForUser(m.userId, m.displayName);
            if (!summary) return null;
            return {
              ...summary,
              isFriend: currentFriends.includes(m.userId)
            };
          })
        );

        return new Response(
          JSON.stringify({
            success: true,
            results: summaries.filter(Boolean)
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      if (action === 'get_friends') {
        if (!userId || userId === 'user-guest') {
          return new Response(
            JSON.stringify({ success: false, error: 'Valid userId required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const [friendIds, dirMap] = await Promise.all([getFriendsIds(userId), getDirectoryMap()]);
        const friends = await Promise.all(
          friendIds.map((fid) => getSummaryForUser(fid, dirMap.get(fid)?.displayName || fid))
        );

        return new Response(
          JSON.stringify({
            success: true,
            friends: friends.filter(Boolean)
          }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      if (action === 'get_messages') {
        const friendId = (url.searchParams.get('friendId') || '').trim();
        if (!userId || !friendId || userId === 'user-guest') {
          return new Response(
            JSON.stringify({ success: false, error: 'userId and friendId required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const chatKey = getChatKey(userId, friendId);
        const chatDoc = (await communityStore.get(chatKey, { type: 'json' })) as { messages?: CommunityMessage[] } | null;

        return new Response(
          JSON.stringify({
            success: true,
            messages: Array.isArray(chatDoc?.messages) ? chatDoc!.messages : []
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
      const body = await req.json().catch(() => ({}));
      const action = body?.action;

      if (action === 'publish_progress') {
        const summary = body?.summary as CommunityUserSummary | undefined;
        if (!summary?.userId || summary.userId === 'user-guest') {
          return new Response(
            JSON.stringify({ success: false, error: 'Valid userId required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const enriched: CommunityUserSummary = {
          ...summary,
          updatedAt: new Date().toISOString()
        };

        await communityStore.setJSON(`progress_${summary.userId}`, enriched);

        // Keep lightweight searchable directory updated
        const dirList = ((await communityStore.get('directory', { type: 'json' })) as DirectoryEntry[] | null) || [];
        const filtered = dirList.filter((d) => d.userId !== summary.userId);
        filtered.push({
          userId: summary.userId,
          displayName: summary.displayName,
          targetYear: summary.targetYear,
          updatedAt: enriched.updatedAt
        });
        await communityStore.setJSON('directory', filtered);

        return new Response(
          JSON.stringify({ success: true }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      if (action === 'add_friend') {
        const userId = String(body?.userId || '').trim();
        const friendId = String(body?.friendId || '').trim();

        if (!userId || !friendId || userId === 'user-guest' || friendId === 'user-guest') {
          return new Response(
            JSON.stringify({ success: false, error: 'Valid userId and friendId required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }
        if (userId === friendId) {
          return new Response(
            JSON.stringify({ success: false, error: 'Cannot add yourself as a friend' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const dirMap = await getDirectoryMap();
        const targetEntry = dirMap.get(friendId);
        const friendSummary = await getSummaryForUser(friendId, targetEntry?.displayName);
        if (!friendSummary) {
          return new Response(
            JSON.stringify({ success: false, error: 'No aspirant found with that User ID' }),
            { status: 404, headers: CORS_HEADERS }
          );
        }

        // Link mutually so both sides can inspect daily progress & reply cleanly
        await Promise.all([addFriendId(userId, friendId), addFriendId(friendId, userId)]);

        return new Response(
          JSON.stringify({ success: true, friend: friendSummary }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      if (action === 'remove_friend') {
        const userId = String(body?.userId || '').trim();
        const friendId = String(body?.friendId || '').trim();
        if (!userId || !friendId) {
          return new Response(
            JSON.stringify({ success: false, error: 'userId and friendId required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const current = await getFriendsIds(userId);
        const next = current.filter((id) => id !== friendId);
        await communityStore.setJSON(`friends_${userId}`, { friendIds: next });

        return new Response(
          JSON.stringify({ success: true }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      if (action === 'send_message') {
        const senderId = String(body?.senderId || '').trim();
        const senderName = String(body?.senderName || 'CAT Aspirant').trim();
        const friendId = String(body?.friendId || '').trim();
        const text = String(body?.text || '').trim().slice(0, 1000);

        if (!senderId || !friendId || !text || senderId === 'user-guest') {
          return new Response(
            JSON.stringify({ success: false, error: 'senderId, friendId, and text required' }),
            { status: 400, headers: CORS_HEADERS }
          );
        }

        const chatKey = getChatKey(senderId, friendId);
        const chatDoc = (await communityStore.get(chatKey, { type: 'json' })) as { messages?: CommunityMessage[] } | null;
        const prevMessages = Array.isArray(chatDoc?.messages) ? chatDoc!.messages : [];

        const message: CommunityMessage = {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          senderId,
          senderName,
          text,
          createdAt: new Date().toISOString()
        };

        const nextMessages = [...prevMessages, message].slice(-200);
        await communityStore.setJSON(chatKey, { messages: nextMessages });
        await Promise.all([addFriendId(senderId, friendId), addFriendId(friendId, senderId)]);

        return new Response(
          JSON.stringify({ success: true, message, messages: nextMessages }),
          { status: 200, headers: CORS_HEADERS }
        );
      }

      return new Response(
        JSON.stringify({ success: false, error: 'Unknown POST action' }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: `Method ${req.method} not allowed` }),
      { status: 405, headers: CORS_HEADERS }
    );
  } catch (error: any) {
    console.error('Error in community function:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || 'Internal Server Error' }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
};
