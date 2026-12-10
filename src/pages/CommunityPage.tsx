import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Send,
  Copy,
  Check,
  Flame,
  Clock,
  Target,
  MessageSquare,
  Trash2,
  RefreshCw,
  BookOpen,
  Sparkles,
  Puzzle,
  Zap
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import {
  CommunityUserSummary,
  CommunityMessage,
  searchUsersByUserId,
  fetchCommunityFriends,
  addCommunityFriend,
  removeCommunityFriend,
  fetchChatMessages,
  sendChatMessage,
  publishDailyProgressSnapshot
} from '../services/communityService';
import { loadUserVocabProgress } from '../services/vocabularyService';
import { format } from 'date-fns';

function formatMinutes(mins: number): string {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}

function getInitials(name: string): string {
  return (name || 'CA')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

export const CommunityPage: React.FC = () => {
  const {
    profile,
    todayGoals,
    activities,
    aeonHabit,
    puzzleHabit,
    speedMathHabit,
    stats
  } = useAppData();

  const [copiedId, setCopiedId] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<CommunityUserSummary[] | null>(null);

  const [friends, setFriends] = useState<CommunityUserSummary[]>([]);
  const [isLoadingFriends, setIsLoadingFriends] = useState(true);
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);

  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const buildMySummary = useCallback((): CommunityUserSummary => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const vocab = loadUserVocabProgress(profile.id);
    const todaySession = vocab?.sessionsHistory?.[todayStr];
    const vocabToday = todaySession
      ? Object.keys(todaySession.wordReviews || {}).length +
        Object.keys(todaySession.rootReviews || {}).length
      : 0;
    const todayStudyMinutes = activities
      .filter((a) => a.date === todayStr && Number(a.durationMinutes) > 0)
      .reduce((acc, a) => acc + Number(a.durationMinutes || 0), 0);

    return {
      userId: profile.id,
      displayName: profile.displayName || 'CAT Aspirant',
      targetYear: profile.catTargetYear || 2027,
      todayDate: todayStr,
      dailyGoalsDone: todayGoals.filter((g) => g.completed).length,
      dailyGoalsTotal: todayGoals.length,
      aeonDoneToday: aeonHabit.isTodayDone,
      vocabReviewedToday: vocabToday,
      puzzleDoneToday: puzzleHabit.isTodayDone,
      speedMathDoneToday: speedMathHabit.isTodayDone,
      todayStudyMinutes,
      streakDays: stats.currentStreak,
      updatedAt: new Date().toISOString()
    };
  }, [
    profile.id,
    profile.displayName,
    profile.catTargetYear,
    todayGoals,
    activities,
    aeonHabit.isTodayDone,
    puzzleHabit.isTodayDone,
    speedMathHabit.isTodayDone,
    stats.currentStreak
  ]);

  const loadFriends = useCallback(async (silent = false) => {
    if (!profile.id || profile.id === 'user-guest') return;
    if (!silent) setIsLoadingFriends(true);
    try {
      const res = await fetchCommunityFriends(profile.id);
      if (res.success) {
        setFriends(res.friends);
        setSelectedFriendId((prev) => {
          if (prev && res.friends.some((f) => f.userId === prev)) return prev;
          return res.friends[0]?.userId || null;
        });
      }
    } finally {
      if (!silent) setIsLoadingFriends(false);
    }
  }, [profile.id]);

  // Publish live progress and load friends on mount
  useEffect(() => {
    if (!profile.id || profile.id === 'user-guest') return;
    publishDailyProgressSnapshot(buildMySummary());
    loadFriends(false);
  }, [profile.id, buildMySummary, loadFriends]);

  // Refresh friends progress cleanly every 20s while page is open
  useEffect(() => {
    if (!profile.id || profile.id === 'user-guest') return;
    const id = setInterval(() => {
      loadFriends(true);
    }, 20000);
    return () => clearInterval(id);
  }, [profile.id, loadFriends]);

  // Load chat messages when a friend is selected + poll every 5s while viewing chat
  const loadMessages = useCallback(
    async (friendId: string, silent = false) => {
      if (!profile.id || !friendId) return;
      if (!silent) setIsLoadingMessages(true);
      try {
        const res = await fetchChatMessages(profile.id, friendId);
        if (res.success) {
          setMessages(res.messages);
        }
      } finally {
        if (!silent) setIsLoadingMessages(false);
      }
    },
    [profile.id]
  );

  useEffect(() => {
    if (!selectedFriendId) {
      setMessages([]);
      return;
    }
    loadMessages(selectedFriendId, false);
    const id = setInterval(() => {
      loadMessages(selectedFriendId, true);
    }, 5000);
    return () => clearInterval(id);
  }, [selectedFriendId, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedFriendId]);

  const handleCopyMyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.id);
      setCopiedId(true);
      toast.success('User ID copied!');
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      toast.info(`Your User ID: ${profile.id}`);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) {
      toast.info('Enter at least 2 characters of a User ID.');
      return;
    }
    setIsSearching(true);
    try {
      const res = await searchUsersByUserId(q, profile.id);
      if (res.success) {
        setSearchResults(res.results);
      } else {
        toast.error(res.error || 'Search failed.');
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddFriend = async (friendId: string) => {
    const res = await addCommunityFriend(profile.id, friendId);
    if (res.success && res.friend) {
      toast.success(`Added ${res.friend.displayName} to Community!`);
      setFriends((prev) => {
        const filtered = prev.filter((f) => f.userId !== res.friend!.userId);
        return [res.friend!, ...filtered];
      });
      setSearchResults((prev) =>
        prev ? prev.map((r) => (r.userId === friendId ? { ...r, isFriend: true } : r)) : null
      );
      setSelectedFriendId(res.friend.userId);
    } else {
      toast.error(res.error || 'Could not add friend.');
    }
  };

  const handleRemoveFriend = async (friendId: string, name: string) => {
    const res = await removeCommunityFriend(profile.id, friendId);
    if (res.success) {
      setFriends((prev) => prev.filter((f) => f.userId !== friendId));
      if (selectedFriendId === friendId) {
        setSelectedFriendId(null);
      }
      toast.info(`Removed ${name}`);
    } else {
      toast.error(res.error || 'Could not remove friend.');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFriendId) return;
    const text = messageInput.trim();
    if (!text) return;

    const optimistic: CommunityMessage = {
      id: `local-${Date.now()}`,
      senderId: profile.id,
      senderName: profile.displayName || 'You',
      text,
      createdAt: new Date().toISOString()
    };

    setMessages((prev) => [...prev, optimistic]);
    setMessageInput('');
    setIsSending(true);
    try {
      const res = await sendChatMessage(
        profile.id,
        profile.displayName || 'CAT Aspirant',
        selectedFriendId,
        text
      );
      if (res.success && res.messages) {
        setMessages(res.messages);
      } else if (!res.success) {
        toast.error(res.error || 'Failed to send message.');
      }
    } finally {
      setIsSending(false);
    }
  };

  const selectedFriend = friends.find((f) => f.userId === selectedFriendId) || null;
  const mySummary = buildMySummary();

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {/* Header + Your User ID Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl glass-tint text-white shadow-xs">
            <Users className="h-4.5 w-4.5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Community</h1>
          <Badge variant="blue" className="font-mono text-xs">
            {friends.length} {friends.length === 1 ? 'Friend' : 'Friends'}
          </Badge>
        </div>

        <button
          type="button"
          onClick={handleCopyMyId}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-regular border border-border/70 text-xs hover:bg-muted/30 transition-colors cursor-pointer self-start sm:self-auto"
          title="Copy your User ID to share with friends"
        >
          <span className="text-muted-foreground">Your User ID:</span>
          <span className="font-mono font-bold text-foreground">{profile.id}</span>
          {copiedId ? (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-muted-foreground" />
          )}
        </button>
      </div>

      {/* Find Friends by User ID */}
      <div className="rounded-3xl glass-regular border border-border/70 p-4 sm:p-5 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search person by User ID (e.g. user-sangamesh-vu)..."
              className="pl-9 h-9 text-xs font-mono"
            />
          </div>
          <Button
            type="submit"
            disabled={isSearching}
            size="sm"
            className="h-9 px-4 gap-1.5 text-xs font-bold cursor-pointer shrink-0"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{isSearching ? 'Searching...' : 'Search ID'}</span>
          </Button>
        </form>

        {searchResults !== null && (
          <div className="space-y-2 pt-1">
            {searchResults.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No user found matching <span className="font-mono">{searchQuery}</span>.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {searchResults.map((user) => {
                  const alreadyFriend =
                    user.isFriend || friends.some((f) => f.userId === user.userId);
                  return (
                    <div
                      key={user.userId}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl glass-thin border border-border/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl glass-tint text-white font-bold text-xs shrink-0">
                          {getInitials(user.displayName)}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-foreground block truncate">
                            {user.displayName}
                          </span>
                          <span className="text-[11px] font-mono text-muted-foreground block truncate">
                            {user.userId}
                          </span>
                        </div>
                      </div>

                      {alreadyFriend ? (
                        <Badge variant="success" className="text-[10px] shrink-0">
                          Added
                        </Badge>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleAddFriend(user.userId)}
                          className="h-8 px-3 gap-1 text-xs font-semibold cursor-pointer shrink-0"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>Add</span>
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main 2-Column Workspace: Friends & Daily Progress (Left) + Chat (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Friends & Daily Progress */}
        <div className="lg:col-span-5 rounded-3xl glass-regular border border-border/70 overflow-hidden">
          <div className="px-4 py-3.5 border-b border-border/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-bold text-foreground">Friends &amp; Daily Progress</h2>
            </div>
            <button
              type="button"
              onClick={() => loadFriends(false)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors cursor-pointer"
              title="Refresh friend progress"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isLoadingFriends && 'animate-spin')} />
            </button>
          </div>

          <div className="p-3 space-y-2.5 max-h-[540px] overflow-y-auto">
            {/* Compact self status strip */}
            <div className="p-3 rounded-2xl glass-thin border border-blue-500/25 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-foreground block truncate">
                  You ({mySummary.displayName})
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Goals {mySummary.dailyGoalsDone}/{mySummary.dailyGoalsTotal} ·{' '}
                  {formatMinutes(mySummary.todayStudyMinutes)} · {mySummary.streakDays}d streak
                </span>
              </div>
              <Badge variant="blue" className="text-[10px] shrink-0">
                You
              </Badge>
            </div>

            {isLoadingFriends && friends.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                Loading community...
              </div>
            ) : friends.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5 border border-dashed border-border/70 rounded-2xl">
                <Users className="h-7 w-7 text-muted-foreground/50 mx-auto" />
                <p className="text-xs font-semibold text-foreground">No friends added yet</p>
                <p className="text-[11px] text-muted-foreground">
                  Search by User ID above to connect.
                </p>
              </div>
            ) : (
              friends.map((friend) => {
                const isSelected = selectedFriendId === friend.userId;
                const goalsPct =
                  friend.dailyGoalsTotal > 0
                    ? Math.round((friend.dailyGoalsDone / friend.dailyGoalsTotal) * 100)
                    : 0;

                return (
                  <div
                    key={friend.userId}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedFriendId(friend.userId)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelectedFriendId(friend.userId)}
                    className={cn(
                      'p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2.5',
                      isSelected
                        ? 'glass-thick border-blue-500/50 dark:border-white/30 shadow-sm'
                        : 'glass-thin border-border/60 hover:border-border'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl glass-tint text-white font-bold text-xs shrink-0">
                          {getInitials(friend.displayName)}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-foreground block truncate">
                            {friend.displayName}
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground block truncate">
                            {friend.userId}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold">
                          <Flame className="h-3 w-3" />
                          {friend.streakDays}d
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveFriend(friend.userId, friend.displayName);
                          }}
                          className="p-1 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Remove friend"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Today's Progress Metrics */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">
                          Goals:{' '}
                          <strong className="font-mono text-foreground">
                            {friend.dailyGoalsDone}/{friend.dailyGoalsTotal}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
                          <Clock className="h-3 w-3 text-blue-500" />
                          {formatMinutes(friend.todayStudyMinutes)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted/60 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-white rounded-full transition-all"
                          style={{ width: `${goalsPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Daily Habit Dots */}
                    <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border',
                          friend.aeonDoneToday
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300 font-semibold'
                            : 'border-border/60 text-muted-foreground'
                        )}
                      >
                        <BookOpen className="h-2.5 w-2.5" />
                        Aeon
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border',
                          friend.vocabReviewedToday >= 10
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300 font-semibold'
                            : 'border-border/60 text-muted-foreground'
                        )}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        Vocab {friend.vocabReviewedToday}/10
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border',
                          friend.puzzleDoneToday
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300 font-semibold'
                            : 'border-border/60 text-muted-foreground'
                        )}
                      >
                        <Puzzle className="h-2.5 w-2.5" />
                        Puzzle
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border',
                          friend.speedMathDoneToday
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300 font-semibold'
                            : 'border-border/60 text-muted-foreground'
                        )}
                      >
                        <Zap className="h-2.5 w-2.5" />
                        Vedic
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: 1-on-1 Chat Panel */}
        <div className="lg:col-span-7 rounded-3xl glass-regular border border-border/70 flex flex-col h-[580px] overflow-hidden">
          {!selectedFriend ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
              <MessageSquare className="h-9 w-9 text-muted-foreground/40" />
              <p className="text-sm font-bold text-foreground">Select a friend to chat</p>
              <p className="text-xs text-muted-foreground">
                Search by User ID or pick a friend on the left.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header with Friend Daily Progress Summary */}
              <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl glass-tint text-white font-bold text-xs shrink-0">
                    {getInitials(selectedFriend.displayName)}
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-foreground block truncate">
                      {selectedFriend.displayName}
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground block truncate">
                      Today: {selectedFriend.dailyGoalsDone}/{selectedFriend.dailyGoalsTotal} goals ·{' '}
                      {formatMinutes(selectedFriend.todayStudyMinutes)} · {selectedFriend.streakDays}d streak
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => loadMessages(selectedFriend.userId, false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors cursor-pointer"
                  title="Refresh chat"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', isLoadingMessages && 'animate-spin')} />
                </button>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                    Say hi to {selectedFriend.displayName}
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === profile.id;
                    return (
                      <div
                        key={msg.id}
                        className={cn('flex flex-col max-w-[80%]', isMine ? 'ml-auto items-end' : 'mr-auto items-start')}
                      >
                        <div
                          className={cn(
                            'px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words',
                            isMine
                              ? 'glass-tint text-white rounded-br-sm'
                              : 'glass-thin border border-border/60 text-foreground rounded-bl-sm'
                          )}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono mt-0.5 px-1">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-border/60 flex items-center gap-2"
              >
                <Input
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={`Message ${selectedFriend.displayName}...`}
                  className="flex-1 h-9 text-xs"
                  maxLength={1000}
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSending || !messageInput.trim()}
                  className="h-9 px-3.5 gap-1.5 text-xs font-bold cursor-pointer shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send</span>
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
