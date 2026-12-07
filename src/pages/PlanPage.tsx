import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { WeeklyPlannerPage } from './WeeklyPlannerPage';
import { TopicTrackerPage } from './TopicTrackerPage';
import { TimetablePage } from './TimetablePage';
import { useAppData } from '../context/AppDataContext';
import { Calendar, CheckSquare, Clock } from 'lucide-react';

interface PlanPageProps {
  defaultTab?: 'timetable' | 'planner' | 'topics';
}

export const PlanPage: React.FC<PlanPageProps> = ({ defaultTab = 'planner' }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { profile, stats } = useAppData();
  const rawTab = searchParams.get('tab');
  const currentTab =
    rawTab === 'timetable' || rawTab === 'topics' || rawTab === 'planner' ? rawTab : defaultTab;

  const handleTabChange = (tabId: string) => {
    const nextParams: Record<string, string> = { tab: tabId };
    const weekParam = searchParams.get('week');
    if (weekParam) nextParams.week = weekParam;
    setSearchParams(nextParams);
  };

  let formattedPrepStart = 'Dec 1, 2026';
  try {
    formattedPrepStart = format(parseISO(profile.prepStartDate || '2026-12-01'), 'MMM d, yyyy');
  } catch {
    formattedPrepStart = 'Dec 1, 2026';
  }

  return (
    <div className="space-y-6">
      {/* Plan Hub Header & Segmented Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/60 pb-4 dark:border-slate-800/60">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Plan & Preparation Roadmap
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Preparation Calendar started {formattedPrepStart} • Week {stats.currentWeek} of 52
          </p>
        </div>

        <div className="w-full sm:w-auto">
          <SegmentedTabs
            value={currentTab}
            onChange={handleTabChange}
            options={[
              { id: 'timetable', label: 'Timetable', icon: <Clock className="h-4 w-4" /> },
              { id: 'planner', label: 'Weekly Planner', icon: <Calendar className="h-4 w-4" /> },
              { id: 'topics', label: 'Topics', icon: <CheckSquare className="h-4 w-4" /> },
            ]}
          />
        </div>
      </div>

      {/* Tab Content View */}
      <div>
        {currentTab === 'timetable' && <TimetablePage />}
        {currentTab === 'planner' && <WeeklyPlannerPage />}
        {currentTab === 'topics' && <TopicTrackerPage />}
      </div>
    </div>
  );
};

export default PlanPage;
