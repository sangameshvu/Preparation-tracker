import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { addDays, format, parseISO, isSameDay } from 'date-fns';
import {
  Clock,
  Calendar,
  Plus,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Edit2,
  Repeat,
  ExternalLink,
  CalendarDays,
  Eye
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { ClassTimetableEntry, SectionType } from '../types';
import {
  TIMETABLE_DAYS,
  formatClassTime,
  getClassesForWeek,
  getSectionStyle,
  WeekTimetableModal
} from '../components/plan/WeekTimetableModal';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

export const TimetablePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const {
    profile,
    stats,
    weeklyPlans,
    classTimetable,
    addClassTimetableEntry,
    updateClassTimetableEntry,
    deleteClassTimetableEntry
  } = useAppData();

  const urlWeek = Number(searchParams.get('week'));
  const initialWeek =
    Number.isFinite(urlWeek) && urlWeek >= 1 && urlWeek <= 52 ? urlWeek : stats.currentWeek;

  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(initialWeek);
  const [isWeekModalOpen, setIsWeekModalOpen] = useState<boolean>(false);
  const prevCurrentWeekRef = useRef(stats.currentWeek);

  // Sync week if URL query param updates or active week recalculates on cloud sync
  useEffect(() => {
    const paramWeek = Number(searchParams.get('week'));
    if (Number.isFinite(paramWeek) && paramWeek >= 1 && paramWeek <= 52) {
      setSelectedWeekNum(paramWeek);
    } else if (prevCurrentWeekRef.current !== stats.currentWeek) {
      if (selectedWeekNum === prevCurrentWeekRef.current) {
        setSelectedWeekNum(stats.currentWeek);
      }
      prevCurrentWeekRef.current = stats.currentWeek;
    }
  }, [searchParams, stats.currentWeek, selectedWeekNum]);

  const selectedPlan = useMemo(
    () => weeklyPlans.find((w) => w.weekNumber === selectedWeekNum) || weeklyPlans[0],
    [weeklyPlans, selectedWeekNum]
  );

  // Add Class Form State
  const todayDayIdx = (new Date().getDay() + 6) % 7;
  const [dayIndex, setDayIndex] = useState<number>(todayDayIdx);
  const [startTime, setStartTime] = useState<string>('19:00');
  const [endTime, setEndTime] = useState<string>('20:30');
  const [section, setSection] = useState<SectionType>('Quant');
  const [title, setTitle] = useState<string>('');
  const [instructorOrLink, setInstructorOrLink] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [formWeekNum, setFormWeekNum] = useState<number>(initialWeek);

  // Keep form target week aligned when user switches week
  useEffect(() => {
    setFormWeekNum(selectedWeekNum);
  }, [selectedWeekNum]);

  // Edit Modal State
  const [editingEntry, setEditingEntry] = useState<ClassTimetableEntry | null>(null);
  const [editDayIndex, setEditDayIndex] = useState<number>(0);
  const [editStartTime, setEditStartTime] = useState<string>('19:00');
  const [editEndTime, setEditEndTime] = useState<string>('');
  const [editSection, setEditSection] = useState<SectionType>('Quant');
  const [editTitle, setEditTitle] = useState<string>('');
  const [editInstructorOrLink, setEditInstructorOrLink] = useState<string>('');
  const [editIsRecurring, setEditIsRecurring] = useState<boolean>(false);
  const [editWeekNum, setEditWeekNum] = useState<number>(1);

  const weekClasses = useMemo(
    () => getClassesForWeek(classTimetable, selectedWeekNum),
    [classTimetable, selectedWeekNum]
  );

  const weekStartDate = useMemo(() => {
    try {
      return parseISO(selectedPlan?.startDate || '2026-12-01');
    } catch {
      return new Date();
    }
  }, [selectedPlan?.startDate]);

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startTime) {
      toast.error('Please specify the class start timestamp.');
      return;
    }
    const resolvedTitle = title.trim() || `${section} Class`;
    addClassTimetableEntry({
      dayIndex,
      startTime,
      endTime: endTime.trim() || undefined,
      section,
      title: resolvedTitle,
      instructorOrLink: instructorOrLink.trim() || undefined,
      isRecurring,
      weekNumber: isRecurring ? undefined : formWeekNum
    });

    if (!isRecurring && formWeekNum !== selectedWeekNum) {
      setSelectedWeekNum(formWeekNum);
    }

    toast.success(
      `Scheduled "${resolvedTitle}" on ${TIMETABLE_DAYS[dayIndex]} at ${formatClassTime(
        startTime,
        profile.timeFormat
      )} (${isRecurring ? 'Weekly' : `Week ${formWeekNum}`}).`
    );
    setTitle('');
    setInstructorOrLink('');
  };

  const handleOpenEdit = (entry: ClassTimetableEntry) => {
    setEditingEntry(entry);
    setEditDayIndex(entry.dayIndex);
    setEditStartTime(entry.startTime);
    setEditEndTime(entry.endTime || '');
    setEditSection(entry.section);
    setEditTitle(entry.title);
    setEditInstructorOrLink(entry.instructorOrLink || '');
    setEditIsRecurring(Boolean(entry.isRecurring));
    setEditWeekNum(entry.weekNumber || selectedWeekNum);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry || !editStartTime) return;
    updateClassTimetableEntry(editingEntry.id, {
      dayIndex: editDayIndex,
      startTime: editStartTime,
      endTime: editEndTime.trim() || undefined,
      section: editSection,
      title: editTitle.trim() || `${editSection} Class`,
      instructorOrLink: editInstructorOrLink.trim() || undefined,
      isRecurring: editIsRecurring,
      weekNumber: editIsRecurring ? undefined : editWeekNum
    });
    setEditingEntry(null);
    toast.success('Class schedule updated.');
  };

  const handleDelete = (entry: ClassTimetableEntry) => {
    deleteClassTimetableEntry(entry.id);
    toast.info(`Removed "${entry.title}" from timetable.`);
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* 1. Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Class Timetable</h1>
            <Badge variant="blue" className="font-mono text-xs font-semibold shrink-0">
              Week {selectedWeekNum} • {weekClasses.length} {weekClasses.length === 1 ? 'Class' : 'Classes'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Specify the day of the week and exact timestamp when each class is organized, then view any week&apos;s timetable on demand.
          </p>
        </div>

        {/* Prominent Show Week Timetable Button */}
        <Button
          type="button"
          onClick={() => setIsWeekModalOpen(true)}
          className="h-9 px-4 gap-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Eye className="h-4 w-4 shrink-0" />
          <span>Show Week {selectedWeekNum} Timetable</span>
        </Button>
      </div>

      {/* 2. Add Class Form Card (Day of the Week & Timestamp) */}
      <Card className="rounded-2xl border border-blue-200/70 dark:border-blue-900/40 bg-card shadow-xs">
        <CardHeader className="pb-3 border-b border-border/60">
          <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <span>Organize Class Session</span>
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Choose the day of the week and class timestamp. Add it to a specific preparation week or repeat weekly.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4">
          <form onSubmit={handleAddClass} className="space-y-4">
            {/* Day of the Week Selector Pills */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Day of the Week
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TIMETABLE_DAYS.map((dayLabel, idx) => (
                  <button
                    key={dayLabel}
                    type="button"
                    onClick={() => setDayIndex(idx)}
                    className={cn(
                      'py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex-1 min-w-[78px] text-center whitespace-nowrap',
                      dayIndex === idx
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900/50 text-muted-foreground border-border/70 hover:text-foreground hover:border-blue-400'
                    )}
                  >
                    <span>{dayLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Timestamp, Section, Week & Class Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="tt-start-time" className="text-xs font-semibold text-foreground block">
                  Class Start Timestamp *
                </label>
                <Input
                  id="tt-start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  className="text-xs font-mono h-9 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tt-end-time" className="text-xs font-semibold text-foreground block">
                  End Timestamp (Optional)
                </label>
                <Input
                  id="tt-end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="text-xs font-mono h-9 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Subject / Section</label>
                <Select value={section} onValueChange={(v) => setSection(v as SectionType)}>
                  <SelectTrigger className="text-xs h-9 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Quant">Quant</SelectItem>
                    <SelectItem value="DILR">DILR</SelectItem>
                    <SelectItem value="VARC">VARC</SelectItem>
                    <SelectItem value="General">General / Workshop</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Target Week</label>
                <Select
                  value={isRecurring ? 'recurring' : String(formWeekNum)}
                  onValueChange={(v) => {
                    if (v === 'recurring') {
                      setIsRecurring(true);
                    } else {
                      setIsRecurring(false);
                      setFormWeekNum(Number(v));
                    }
                  }}
                >
                  <SelectTrigger className="text-xs h-9 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="recurring">Every Week (Recurring Weekly)</SelectItem>
                    {weeklyPlans.map((w) => (
                      <SelectItem key={w.id} value={String(w.weekNumber)}>
                        Week {w.weekNumber} ({w.startDate} to {w.endDate})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="tt-class-title" className="text-xs font-semibold text-foreground block">
                  Class Name / Topic (Optional)
                </label>
                <Input
                  id="tt-class-title"
                  placeholder={`e.g., ${section} Live Concept Session (defaults to "${section} Class")`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-xs h-9 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tt-class-link" className="text-xs font-semibold text-foreground block">
                  Mentor / Platform / Link (Optional)
                </label>
                <Input
                  id="tt-class-link"
                  placeholder="e.g., Zoom link, YouTube Live, or Faculty name"
                  value={instructorOrLink}
                  onChange={(e) => setInstructorOrLink(e.target.value)}
                  className="text-xs h-9 rounded-xl"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <Checkbox
                  checked={isRecurring}
                  onCheckedChange={(checked) => setIsRecurring(Boolean(checked))}
                />
                <span>Repeat this class every week on {TIMETABLE_DAYS[dayIndex]}</span>
              </label>

              <Button
                type="submit"
                size="sm"
                className="h-9 px-4 gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add to Timetable</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 3. Week Selector Bar + View Week Timetable Button */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-2xl border border-border/80 bg-card shadow-xs">
        <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg cursor-pointer shrink-0"
            disabled={selectedWeekNum <= 1}
            onClick={() => setSelectedWeekNum((w) => Math.max(1, w - 1))}
            title="Previous Week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Select
            value={String(selectedWeekNum)}
            onValueChange={(val) => setSelectedWeekNum(Number(val))}
          >
            <SelectTrigger className="h-8 text-xs font-semibold min-w-0 flex-1 sm:flex-initial sm:w-[250px] rounded-lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {weeklyPlans.map((w) => (
                <SelectItem key={w.id} value={String(w.weekNumber)} className="text-xs">
                  Week {w.weekNumber} ({w.startDate} to {w.endDate})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg cursor-pointer shrink-0"
            disabled={selectedWeekNum >= 52}
            onClick={() => setSelectedWeekNum((w) => Math.min(52, w + 1))}
            title="Next Week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {selectedWeekNum === stats.currentWeek && (
            <Badge variant="blue" className="text-[11px] shrink-0">Active Week</Badge>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSelectedWeekNum(stats.currentWeek)}
            className="h-8 text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer shrink-0"
          >
            Jump to Current
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsWeekModalOpen(true)}
            className="h-8 text-xs font-semibold gap-1.5 border-blue-200 dark:border-blue-900/60 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <span>Week {selectedWeekNum} Timetable</span>
          </Button>
        </div>
      </div>

      {/* 4. Selected Week Monday–Sunday Class Timetable Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {TIMETABLE_DAYS.map((dayName, idx) => {
          const dayDate = addDays(weekStartDate, idx);
          const isToday = isSameDay(dayDate, new Date());
          const dayClasses = weekClasses.filter((c) => c.dayIndex === idx);

          return (
            <div
              key={dayName}
              className={cn(
                'flex flex-col rounded-2xl glass-card p-3 shadow-xs min-h-[220px] transition-all',
                isToday ? 'ring-2 ring-blue-500/70 bg-blue-50/20 dark:bg-blue-950/20' : ''
              )}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-border/50">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-foreground">{dayName.slice(0, 3)}</span>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {format(dayDate, 'MMM d')}
                  </span>
                </div>
                {isToday ? (
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-blue-600 text-white">
                    Today
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDayIndex(idx);
                      document.getElementById('tt-start-time')?.focus();
                    }}
                    className="h-5 w-5 rounded-md flex items-center justify-center text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10 cursor-pointer"
                    title={`Quick select ${dayName} in scheduler`}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Day Classes List */}
              <div className="space-y-2 flex-1">
                {dayClasses.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <span className="text-[11px] text-muted-foreground/70 italic">No classes</span>
                  </div>
                ) : (
                  dayClasses.map((cls) => {
                    const style = getSectionStyle(cls.section);
                    const formattedRange = cls.endTime
                      ? `${formatClassTime(cls.startTime, profile.timeFormat)} – ${formatClassTime(
                          cls.endTime,
                          profile.timeFormat
                        )}`
                      : formatClassTime(cls.startTime, profile.timeFormat);

                    return (
                      <div
                        key={cls.id}
                        className={cn('p-2.5 rounded-xl border text-[11px] space-y-1.5 relative group', style.card)}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={cn('text-[9px] font-bold px-1.5 py-0.2 rounded border', style.badge)}>
                            {cls.section}
                          </span>
                          <div className="flex items-center gap-0.5 opacity-70 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(cls)}
                              className="p-0.5 text-muted-foreground hover:text-blue-600 cursor-pointer"
                              title="Edit class"
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(cls)}
                              className="p-0.5 text-muted-foreground hover:text-rose-600 cursor-pointer"
                              title="Delete class"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 font-mono text-[10px] font-bold text-foreground">
                          <Clock className="h-3 w-3 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span>{formattedRange}</span>
                        </div>

                        <p className="font-semibold text-foreground leading-snug break-words">
                          {cls.title}
                        </p>

                        <div className="flex items-center justify-between text-[9px] text-muted-foreground pt-0.5">
                          {cls.isRecurring ? (
                            <span className="inline-flex items-center gap-0.5 font-medium">
                              <Repeat className="h-2.5 w-2.5" /> Weekly
                            </span>
                          ) : (
                            <span className="font-mono">Week {cls.weekNumber}</span>
                          )}
                          {cls.instructorOrLink && (
                            <span className="truncate max-w-[90px] inline-flex items-center gap-0.5" title={cls.instructorOrLink}>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                              {cls.instructorOrLink}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal 1: Dedicated "Show Week Timetable" View for That Particular Week */}
      <WeekTimetableModal
        open={isWeekModalOpen}
        onOpenChange={setIsWeekModalOpen}
        weekPlan={selectedPlan}
        weekNumber={selectedWeekNum}
        entries={classTimetable}
        timeFormat={profile.timeFormat}
        onDeleteEntry={(id) => deleteClassTimetableEntry(id)}
      />

      {/* Modal 2: Edit Scheduled Class */}
      {editingEntry && (
        <Dialog open={Boolean(editingEntry)} onOpenChange={(open) => !open && setEditingEntry(null)}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                <span>Edit Class Schedule</span>
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Day of the Week</label>
                  <Select value={String(editDayIndex)} onValueChange={(v) => setEditDayIndex(Number(v))}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMETABLE_DAYS.map((d, i) => (
                        <SelectItem key={d} value={String(i)}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Section</label>
                  <Select value={editSection} onValueChange={(v) => setEditSection(v as SectionType)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Quant">Quant</SelectItem>
                      <SelectItem value="DILR">DILR</SelectItem>
                      <SelectItem value="VARC">VARC</SelectItem>
                      <SelectItem value="General">General / Workshop</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">Start Timestamp</label>
                  <Input
                    type="time"
                    value={editStartTime}
                    onChange={(e) => setEditStartTime(e.target.value)}
                    required
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">End Timestamp (Optional)</label>
                  <Input
                    type="time"
                    value={editEndTime}
                    onChange={(e) => setEditEndTime(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Class Name / Topic</label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Target Week</label>
                <Select
                  value={editIsRecurring ? 'recurring' : String(editWeekNum)}
                  onValueChange={(v) => {
                    if (v === 'recurring') {
                      setEditIsRecurring(true);
                    } else {
                      setEditIsRecurring(false);
                      setEditWeekNum(Number(v));
                    }
                  }}
                >
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="recurring">Every Week (Recurring Weekly)</SelectItem>
                    {weeklyPlans.map((w) => (
                      <SelectItem key={w.id} value={String(w.weekNumber)}>
                        Week {w.weekNumber} ({w.startDate} to {w.endDate})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">Mentor / Link (Optional)</label>
                <Input
                  value={editInstructorOrLink}
                  onChange={(e) => setEditInstructorOrLink(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingEntry(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold">
                  Save Changes
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default TimetablePage;
