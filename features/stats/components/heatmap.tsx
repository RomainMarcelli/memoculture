"use client";

import { eachDayOfInterval, format, subDays } from "date-fns";

type Entry = {
  day: string | Date;
  points: number;
};

export function StreakHeatmap({ entries }: { entries: Entry[] }) {
  const days = eachDayOfInterval({ start: subDays(new Date(), 83), end: new Date() });
  const map = new Map(entries.map((entry) => [format(new Date(entry.day), "yyyy-MM-dd"), entry.points]));

  return (
    <div className="grid grid-cols-12 gap-1">
      {days.map((day) => {
        const key = format(day, "yyyy-MM-dd");
        const points = map.get(key) ?? 0;
        const tone =
          points === 0
            ? "bg-slate-800"
            : points < 3
              ? "bg-green-900"
              : points < 6
                ? "bg-green-700"
                : "bg-green-500";
        return <div key={key} className={`h-3 w-3 rounded-[4px] ${tone}`} title={`${key}: ${points} point(s)`} />;
      })}
    </div>
  );
}
