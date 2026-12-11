import React, { useState, useEffect, useRef } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { MAIN_ADMIN_EMAIL } from '../../services/accessManagementService';
import {
  ShieldCheck,
  UserCheck,
  UserX,
  Clock,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Trash2,
  LogOut,
  Users
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';

export const AccessManagementPanel: React.FC = () => {
  const {
    profile,
    isAuthenticated,
    isMainAdmin,
    login,
    logout,
    accessRequests,
    pendingAccessCount,
    isLoadingAccessRequests,
    refreshAccessRequests,
    approveAccessRequest,
    rejectAccessRequest,
    deleteAccessRequest
  } = useAppData();

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>(
    pendingAccessCount > 0 ? 'pending' : 'approved'
  );
  const userPickedFilterRef = useRef(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionNote, setRejectionNote] = useState('');

  // Auto-switch to Authorized Users tab when pending queue clears unless admin manually chose a tab
  useEffect(() => {
    if (userPickedFilterRef.current) return;
    setStatusFilter(pendingAccessCount > 0 ? 'pending' : 'approved');
  }, [pendingAccessCount]);

  // Main Admin Sign-In Gate state (blank by default)
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Auto-refresh requests while Main Admin is viewing Access Management
  useEffect(() => {
    if (!isMainAdmin) return;
    refreshAccessRequests();
    const interval = setInterval(() => {
      refreshAccessRequests();
    }, 15000);
    return () => clearInterval(interval);
  }, [isMainAdmin, refreshAccessRequests]);

  const handleMainAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = adminEmailInput.trim().toLowerCase();
    if (clean !== MAIN_ADMIN_EMAIL) {
      toast.error(`Access denied: Only ${MAIN_ADMIN_EMAIL} is authorized as the Main Admin.`);
      return;
    }
    setIsLoggingIn(true);
    try {
      const res = await login(clean, adminPasswordInput);
      if (res.success) {
        setAdminEmailInput('');
        setAdminPasswordInput('');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (!isMainAdmin) {
    return (
      <Card className="max-w-lg mx-auto glass-thick border border-white/15 shadow-2xl">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl glass-tint text-white shadow-md">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-foreground">
                Access Management — Main Admin Only
              </CardTitle>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-4">
          {isAuthenticated && profile.email && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
              <div>
                <strong className="block">Restricted Access</strong>
                <span>
                  Currently signed in as <span className="font-mono">{profile.email}</span>. Access Management is strictly limited to <span className="font-mono">{MAIN_ADMIN_EMAIL}</span>.
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={logout}
                className="shrink-0 text-xs gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          )}

          <form onSubmit={handleMainAdminLogin} className="space-y-3.5">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Main Admin Email ID
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  value={adminEmailInput}
                  onChange={(e) => setAdminEmailInput(e.target.value)}
                  placeholder="Enter main admin email ID"
                  required
                  className="pl-9 h-9 text-xs"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Main Admin Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  placeholder="Enter main admin password"
                  required
                  className="pl-9 pr-9 h-9 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoggingIn}
              className="w-full h-9 text-xs font-bold gap-2 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{isLoggingIn ? 'Verifying Main Admin...' : 'Unlock Access Management'}</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  const approvedCount = accessRequests.filter((r) => r.status === 'approved').length;
  const rejectedCount = accessRequests.filter((r) => r.status === 'rejected').length;

  const filteredRequests = accessRequests.filter((req) => {
    const matchesStatus = statusFilter === 'all' || req.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      req.displayName.toLowerCase().includes(q) ||
      req.email.toLowerCase().includes(q) ||
      req.id.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      await approveAccessRequest(id);
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async (id: string) => {
    setProcessingId(id);
    try {
      const ok = await rejectAccessRequest(id, rejectionNote.trim() || undefined);
      if (ok) {
        setRejectingId(null);
        setRejectionNote('');
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id: string, email: string) => {
    if (!window.confirm(`Remove access record for ${email}?`)) return;
    setProcessingId(id);
    try {
      await deleteAccessRequest(id);
    } finally {
      setProcessingId(null);
    }
  };

  const formatTimestamp = (iso?: string | null) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-5">
      {/* Main Admin Identity Banner */}
      <Card className="glass-regular border border-border/70">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl glass-tint text-white shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-lg font-bold text-foreground">
                    Access Management
                  </CardTitle>
                  <Badge variant="success" className="text-[11px] font-mono">
                    Main Admin: {MAIN_ADMIN_EMAIL}
                  </Badge>
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refreshAccessRequests()}
              disabled={isLoadingAccessRequests}
              className="gap-1.5 text-xs shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingAccessRequests ? 'animate-spin' : ''}`} />
              <span>{isLoadingAccessRequests ? 'Refreshing...' : 'Refresh Requests'}</span>
            </Button>
          </div>
        </CardHeader>

        {/* Summary Counters */}
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl glass-thin border border-amber-500/25">
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Pending Approval
              </span>
              <span className="text-2xl font-black font-mono text-foreground mt-1 block">
                {pendingAccessCount}
              </span>
            </div>

            <div className="p-3 rounded-2xl glass-thin border border-emerald-500/25">
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Authorized Users
              </span>
              <span className="text-2xl font-black font-mono text-foreground mt-1 block">
                {approvedCount}
              </span>
            </div>

            <div className="p-3 rounded-2xl glass-thin border border-rose-500/25">
              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-300 flex items-center gap-1.5">
                <XCircle className="h-3.5 w-3.5" />
                Revoked / Rejected
              </span>
              <span className="text-2xl font-black font-mono text-foreground mt-1 block">
                {rejectedCount}
              </span>
            </div>

            <div className="p-3 rounded-2xl glass-thin">
              <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Total Users
              </span>
              <span className="text-2xl font-black font-mono text-foreground mt-1 block">
                {accessRequests.length}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filter & Requests Queue */}
      <Card className="glass-regular border border-border/70">
        <CardHeader className="pb-3 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'pending', label: `Pending (${pendingAccessCount})` },
                  { id: 'approved', label: `Authorized Users (${approvedCount})` },
                  { id: 'rejected', label: `Revoked / Rejected (${rejectedCount})` },
                  { id: 'all', label: `All (${accessRequests.length})` }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    userPickedFilterRef.current = true;
                    setStatusFilter(tab.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                    statusFilter === tab.id
                      ? 'glass-tint text-white border-white/25'
                      : 'glass-thin text-muted-foreground hover:text-foreground border-border/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, or ID..."
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-3">
          {filteredRequests.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-border/70 bg-muted/20">
              <Clock className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">
                {statusFilter === 'approved'
                  ? 'No authorized users found'
                  : statusFilter === 'rejected'
                  ? 'No revoked or rejected users'
                  : `No ${statusFilter === 'all' ? '' : statusFilter} access requests`}
              </p>
            </div>
          ) : (
            filteredRequests.map((req) => {
              const isBusy = processingId === req.id;
              const isRejecting = rejectingId === req.id;

              return (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl glass-thin border border-border/70 flex flex-col gap-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground truncate">
                          {req.displayName}
                        </span>
                        {req.status === 'pending' && (
                          <Badge variant="warning" className="text-[10px] gap-1">
                            <Clock className="h-3 w-3" />
                            Pending Approval
                          </Badge>
                        )}
                        {req.status === 'approved' && (
                          <Badge variant="success" className="text-[10px] gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Authorized
                          </Badge>
                        )}
                        {req.status === 'rejected' && (
                          <Badge variant="destructive" className="text-[10px] gap-1">
                            <XCircle className="h-3 w-3" />
                            Revoked / Rejected
                          </Badge>
                        )}
                      </div>

                      <div className="text-xs font-mono text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{req.email}</span>
                        <span>•</span>
                        <span>ID: {req.id}</span>
                        <span>•</span>
                        <span>Requested: {formatTimestamp(req.requestedAt)}</span>
                        {req.reviewedAt && (
                          <>
                            <span>•</span>
                            <span>{req.status === 'approved' ? 'Authorized:' : 'Updated:'} {formatTimestamp(req.reviewedAt)}</span>
                          </>
                        )}
                      </div>

                      {req.status === 'rejected' && req.rejectionReason && (
                        <p className="text-[11px] text-rose-500 dark:text-rose-300">
                          Reason: {req.rejectionReason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {req.status !== 'approved' && (
                        <Button
                          type="button"
                          size="sm"
                          variant="emerald"
                          disabled={isBusy}
                          onClick={() => handleApprove(req.id)}
                          className="h-8 text-xs gap-1.5 font-semibold cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>{req.status === 'rejected' ? 'Restore Access' : 'Approve'}</span>
                        </Button>
                      )}

                      {req.status !== 'rejected' && (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(isRejecting ? null : req.id);
                            setRejectionNote('');
                          }}
                          className="h-8 text-xs gap-1.5 font-semibold cursor-pointer"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          <span>{req.status === 'approved' ? 'Revoke Access' : 'Reject'}</span>
                        </Button>
                      )}

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => handleDelete(req.id, req.email)}
                        className="h-8 w-8 text-muted-foreground hover:text-rose-500 cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {isRejecting && (
                    <div className="pt-2 border-t border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <Input
                        value={rejectionNote}
                        onChange={(e) => setRejectionNote(e.target.value)}
                        placeholder={
                          req.status === 'approved'
                            ? 'Optional reason for revoking access...'
                            : 'Optional reason for rejection...'
                        }
                        className="h-8 text-xs flex-1"
                      />
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={isBusy}
                          onClick={() => handleConfirmReject(req.id)}
                          className="h-8 text-xs font-semibold cursor-pointer"
                        >
                          {req.status === 'approved' ? 'Confirm Revoke' : 'Confirm Reject'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectionNote('');
                          }}
                          className="h-8 text-xs cursor-pointer"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
};
