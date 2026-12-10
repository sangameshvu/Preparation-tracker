import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { AccessManagementPanel } from '../components/admin/AccessManagementPanel';
import { Button } from '../components/ui/button';
import { useAppData } from '../context/AppDataContext';

export const AccessManagementPage: React.FC = () => {
  const { isAuthenticated, isMainAdmin } = useAppData();

  // Strictly block non-admin accounts from even viewing or accessing Access Management
  if (!isAuthenticated || !isMainAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl glass-tint text-white">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Admin Access Management
            </h1>
            <p className="text-xs text-muted-foreground font-mono">
              /admin/accessmanagement
            </p>
          </div>
        </div>

        <Link to={isAuthenticated && isMainAdmin ? '/admin' : '/'}>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs cursor-pointer">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isAuthenticated && isMainAdmin ? 'Back to Admin Suite' : 'Back to Sign In'}</span>
          </Button>
        </Link>
      </div>

      <AccessManagementPanel />
    </div>
  );
};
