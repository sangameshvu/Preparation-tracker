import React, { useMemo } from 'react';
import { addDays, format, parseISO, isSameDay } from 'date-fns';
import { Calendar, Clock, Plus, Repeat, Trash2, ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ClassTimetableEntry, SectionType, WeeklyPlanItem } from '../../types';
import { cn } from '../../lib/utils';

export const TIMETABLE_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
] as const;

export function formatClassTime(timeStr: string, timeFormat: '12h' | '24h' = '12h'): string {
  if (!timeStr || !timeStr.includes(':')) return timeStr || '';
  const [hRaw, mRaw] = timeStr.split(':');
  const h = parseInt(hRaw, 10);
  const m = parseInt(mRaw, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getClassesForWeek(entries: ClassTimetableEntry[], weekNumber: number): ClassTimetableEntry[] {
  return entries
    .filter((entry) => entry.isRecurring || entry.weekNumber === weekNumber)
    .sort((a, b) => {
      if (a.dayIndex !== b.dayIndex) return a.dayIndex - b.dayIndex;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
}

export function getSectionStyle(section: SectionType): { badge: string; card: string; dot: string } {
  switch (section) {
    case 'Quant':
      return {
        badge: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
        card: 'border-blue-300/70 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30',
        dot: 'bg-blue-600'
      };
    case 'DILR':
      return {
        badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        card: 'border-emerald-300/70 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30',
        dot: 'bg-emerald-600'
      };
    case 'VARC':
      return {
        badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
        card: 'border-amber-300/70 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30',
        dot: 'bg-amber-500'
      };
    default:
      return {
        badge: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
        card: 'border-purple-300/70 dark:border-purple-800/60 bg-purple-50/70 dark:bg-purple-950/30',
        dot: 'bg-purple-600'
      };
  }
}

interface WeekTimetableModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weekPlan?: WeeklyPlanItem;
  weekNumber: number;
  entries: ClassTimetableEntry[];
  timeFormat?: '12h' | '24h';
  onDeleteEntry?: (id: string) => void;
  onOpenTimetableEditor?: (weekNumber: number) => void;
}

export const WeekTimetableModal: React.FC<WeekTimetableModalProps> = ({
  open,
  onOpenChange,
  weekPlan,
  weekNumber,
  entries,
  timeFormat = '12h',
  onDeleteEntry,
  onOpenTimetableEditor
}) => {
  const weekClasses = useMemo(
    () => getClassesForWeek(entries, weekNumber),
    [entries, weekNumber]
  );

  const weekStartDate = useMemo(() => {
    try {
      return parseISO(weekPlan?.startDate || '2026-12-01');
    } catch {
      return new Date();
    }
  }, [weekPlan?.startDate]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[920px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center justify-between gap-2 text-base sm:text-lg font-bold">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <span>Week {weekNumber} Class Timetable</span>
                {weekPlan && (
                  <span className="ml-2 text-xs font-mono font-normal text-muted-foreground">
                    ({weekPlan.startDate} to {weekPlan.endDate})
                  </span>
                )}
              </div>
            </div>
            <Badge variant="blue" className="text-xs font-mono">
              {weekClasses.length} {weekClasses.length === 1 ? 'Class' : 'Classes'} Scheduled
            </Badge>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Organized class schedule (Monday to Sunday) for Week {weekNumber}, including recurring weekly sessions.
          </DialogDescription>
        </DialogHeader>

        {weekClasses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/80 bg-slate-50/50 dark:bg-slate-900/30 p-8 text-center space-y-3 my-2">
            <Clock className="h-9 w-9 text-muted-foreground/60 mx-auto" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                No classes scheduled for Week {weekNumber} yet
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Add class days and timestamps in the Timetable tab to populate Week {weekNumber}&apos;s class schedule.
              </p>
            </div>
            {onOpenTimetableEditor && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onOpenTimetableEditor(weekNumber);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold gap-1.5 rounded-xl cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Schedule Class for Week {weekNumber}</span>
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 pt-2">
            {TIMETABLE_DAYS.map((dayName, dayIdx) => {
              const dayDate = addDays(weekStartDate, dayIdx);
              const isToday = isSameDay(dayDate, new Date());
              const dayClasses = weekClasses.filter((c) => c.dayIndex === dayIdx);

              return (
                <div
                  key={dayName}
                  className={cn(
                    'flex flex-col rounded-2xl border p-2.5 min-h-[160px] glass-card',
                    isToday
                      ? 'ring-2 ring-blue-500/70 bg-blue-50/30 dark:bg-blue-950/20'
                      : 'border-border/70'
                  )}
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50">
                    <div>
                      <span className="text-xs font-bold text-foreground block">{dayName.slice(0, 3)}</span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {format(dayDate, 'MMM d')}
                      </span>
                    </div>
                    {isToday && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white">
                        Today
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 flex-1">
                    {dayClasses.length === 0 ? (
                      <p className="text-[10px] text-muted-foreground/70 italic text-center py-6">
                        No classes
                      </p>
                    ) : (
                      dayClasses.map((cls) => {
                        const style = getSectionStyle(cls.section);
                        const timeLabel = cls.endTime
                          ? `${formatClassTime(cls.startTime, timeFormat)} – ${formatClassTime(cls.endTime, timeFormat)}`
                          : formatClassTime(cls.startTime, timeFormat);

                        return (
                          <div
                            key={cls.id}
                            className={cn('p-2 rounded-xl border text-[11px] space-y-1 relative group', style.card)}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className={cn('text-[9px] font-bold px-1.5 py-0.2 rounded border', style.badge)}>
                                {cls.section}
                              </span>
                              {onDeleteEntry && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteEntry(cls.id)}
                                  className="opacity-60 group-hover:opacity-100 text-muted-foreground hover:text-rose-600 transition-opacity cursor-pointer"
                                  title="Remove class"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1 font-mono text-[10px] font-bold text-foreground">
                              <Clock className="h-2.5 w-2.5 text-blue-600 dark:text-blue-400 shrink-0" />
                              <span className="truncate">{timeLabel}</span>
                            </div>

                            <p className="font-semibold text-foreground leading-snug break-words">
                              {cls.title}
                            </p>

                            {cls.isRecurring && (
                              <div className="flex items-center gap-1 text-[9px] text-muted-foreground font-medium">
                                <Repeat className="h-2.5 w-2.5" />
                                <span>Weekly</span>
                              </div>
                            )}

                            {cls.instructorOrLink && (
                              <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1" title={cls.instructorOrLink}>
                                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">{cls.instructorOrLink}</span>
                              </p>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/60">
          <span className="text-[11px] text-muted-foreground">
            Tip: Switch between any of the 52 weeks in the Timetable tab to add or adjust class timings.
          </span>
          <div className="flex items-center gap-2">
            {onOpenTimetableEditor && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onOpenTimetableEditor(weekNumber);
                }}
                className="text-xs font-semibold gap-1.5 rounded-xl cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Manage Timetable</span>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
