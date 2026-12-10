import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

interface StudyHoursPoint {
  day: string;
  logged: number;
  target: number;
}

interface WeeklyStudyHoursChartProps {
  data: StudyHoursPoint[];
  isDark: boolean;
}

export const WeeklyStudyHoursChart: React.FC<WeeklyStudyHoursChartProps> = ({ data, isDark }) => {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="loggedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} />
              <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#222222' : '#E8EBF3'} />
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94A3B8' }} domain={[0, 6]} />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const point = payload[0].payload as StudyHoursPoint;
                return (
                  <div className="rounded-2xl border border-border bg-card p-3 shadow-lg text-xs space-y-1">
                    <span className="font-bold text-foreground block">{point.day}</span>
                    <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold">
                      <span>Logged:</span>
                      <span className="font-mono">{point.logged}h</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500 font-medium">
                      <span>Target:</span>
                      <span className="font-mono">{point.target}h</span>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="logged"
            stroke="#2563EB"
            strokeWidth={2.5}
            fill="url(#loggedGradient)"
          />
          <Line
            type="monotone"
            dataKey="target"
            stroke="#94A3B8"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
