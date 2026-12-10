import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppData } from '../../context/AppDataContext';
import type { AccessRequestStatus } from '../../types';
import {
  LogIn,
  UserPlus,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Clock,
  XCircle,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';

export const AccessGateScreen: React.FC = () => {
  const {
    login,
    signup,
    pendingAccessEmail,
    setPendingAccessEmail,
    checkPendingApprovalStatus
  } = useAppData();

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [requestStatus, setRequestStatus] = useState<AccessRequestStatus | 'not_found' | null>(
    pendingAccessEmail ? 'pending' : null
  );
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  useEffect(() => {
    if (!pendingAccessEmail) {
      setRequestStatus(null);
      return;
    }
    setRequestStatus((prev) => prev || 'pending');
    let cancelled = false;
    checkPendingApprovalStatus(pendingAccessEmail).then((status) => {
      if (!cancelled && status !== 'not_found') {
        setRequestStatus(status);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pendingAccessEmail, checkPendingApprovalStatus]);

  const resetInputs = () => {
    setDisplayNameInput('');
    setEmailInput('');
    setPasswordInput('');
    setShowPassword(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) {
      toast.error('Please enter your email ID');
      return;
    }
    if (!passwordInput) {
      toast.error('Please enter your password');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login(emailInput, passwordInput);
      if (res.success) {
        resetInputs();
        return;
      }
      if (res.status === 'pending' || res.status === 'rejected') {
        setRequestStatus(res.status);
        setRejectionReason(res.rejectionReason || null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await signup(displayNameInput, emailInput, passwordInput);
      if (res.success) {
        setRequestStatus('pending');
        setRejectionReason(null);
        resetInputs();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!pendingAccessEmail) return;
    setIsCheckingStatus(true);
    try {
      const status = await checkPendingApprovalStatus(pendingAccessEmail);
      setRequestStatus(status);
      if (status === 'approved') {
        toast.success('Access approved by Main Admin! Please sign in with your email & password.');
      } else if (status === 'rejected') {
        toast.error('Your access request was rejected by the Main Admin.');
      } else {
        toast.info('Still pending Main Admin approval in /admin/accessmanagement.');
      }
    } finally {
      setIsCheckingStatus(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 relative z-10">
      <div className="w-full max-w-md rounded-3xl glass-thick border border-white/15 shadow-2xl p-6 sm:p-7 space-y-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-border/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl glass-tint text-white font-black text-sm shadow-md">
              CAT
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-foreground leading-tight">
                CAT 2027 HQ
              </h1>
              <p className="text-xs text-muted-foreground">
                Approved Member Access Required
              </p>
            </div>
          </div>

          <Link
            to="/admin/accessmanagement"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-thin text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
            title="Main Admin Access Management Portal"
          >
            <ShieldCheck className="h-3 w-3" />
            <span>Admin</span>
          </Link>
        </div>

        {/* Pending / Approved / Rejected Request Banner */}
        {pendingAccessEmail && requestStatus && requestStatus !== 'not_found' ? (
          <div className="space-y-4">
            {requestStatus === 'pending' && (
              <div className="p-4 rounded-2xl glass-thin border border-amber-500/35 bg-amber-500/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="warning" className="text-[11px] gap-1">
                    <Clock className="h-3 w-3" />
                    Pending Main Admin Approval
                  </Badge>
                </div>
                <p className="text-xs text-foreground leading-relaxed">
                  Your signup request for <strong className="font-mono">{pendingAccessEmail}</strong> has been sent to the Admin Panel inside <strong>Access Management</strong> (<span className="font-mono">/admin/accessmanagement</span>).
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  You will receive access to the application only after the Main Admin approves your request.
                </p>
              </div>
            )}

            {requestStatus === 'approved' && (
              <div className="p-4 rounded-2xl glass-thin border border-emerald-500/35 bg-emerald-500/10 space-y-2">
                <Badge variant="success" className="text-[11px] gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Access Approved
                </Badge>
                <p className="text-xs text-foreground leading-relaxed">
                  <strong className="font-mono">{pendingAccessEmail}</strong> has been approved! Click below to sign in and enter CAT 2027 HQ.
                </p>
              </div>
            )}

            {requestStatus === 'rejected' && (
              <div className="p-4 rounded-2xl glass-thin border border-rose-500/35 bg-rose-500/10 space-y-2">
                <Badge variant="destructive" className="text-[11px] gap-1">
                  <XCircle className="h-3 w-3" />
                  Request Rejected
                </Badge>
                <p className="text-xs text-foreground leading-relaxed">
                  Your signup request for <strong className="font-mono">{pendingAccessEmail}</strong> was rejected by the Main Admin.
                </p>
                {rejectionReason && (
                  <p className="text-[11px] text-rose-400">
                    Note: {rejectionReason}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              {requestStatus === 'approved' ? (
                <Button
                  type="button"
                  onClick={() => {
                    setEmailInput(pendingAccessEmail);
                    setPendingAccessEmail(null);
                    setRequestStatus(null);
                    setAuthMode('signin');
                  }}
                  className="flex-1 h-9 text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <span>Proceed to Sign In</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCheckingStatus}
                  onClick={handleCheckStatus}
                  className="flex-1 h-9 text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                  <span>{isCheckingStatus ? 'Checking...' : 'Check Approval Status'}</span>
                </Button>
              )}

              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setPendingAccessEmail(null);
                  setRequestStatus(null);
                  setRejectionReason(null);
                }}
                className="h-9 text-xs cursor-pointer"
              >
                Use Another Account
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 p-1 rounded-2xl glass-thin border border-border/60">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  authMode === 'signin'
                    ? 'glass-regular text-foreground shadow-xs border border-white/15'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  authMode === 'signup'
                    ? 'glass-regular text-foreground shadow-xs border border-white/15'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Sign Up / Request Access</span>
              </button>
            </div>

            {authMode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Email ID
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Enter your email ID"
                      required
                      className="pl-9 h-9 text-xs"
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Enter your password"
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
                  disabled={isSubmitting}
                  className="w-full h-9 text-xs font-bold gap-2 cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{isSubmitting ? 'Verifying Access...' : 'Sign In'}</span>
                </Button>

                <p className="text-[11px] text-center text-muted-foreground">
                  New user?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className="text-foreground font-semibold hover:underline cursor-pointer"
                  >
                    Sign up to request Main Admin approval
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      value={displayNameInput}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      placeholder="Enter your full name"
                      required
                      className="pl-9 h-9 text-xs"
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Email ID
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Enter your email ID"
                      required
                      className="pl-9 h-9 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Create a password (min 4 characters)"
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

                <div className="p-2.5 rounded-xl glass-thin border border-border/60 text-[11px] text-muted-foreground leading-relaxed">
                  Signup requests are routed to <strong className="text-foreground">Admin Access Management</strong> for review. Access is granted once approved by the Main Admin.
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-9 text-xs font-bold gap-2 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{isSubmitting ? 'Sending Request...' : 'Submit Signup Request'}</span>
                </Button>

                <p className="text-[11px] text-center text-muted-foreground">
                  Already approved?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    className="text-foreground font-semibold hover:underline cursor-pointer"
                  >
                    Sign In here
                  </button>
                </p>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
