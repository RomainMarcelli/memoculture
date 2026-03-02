"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type SessionPoint = {
  createdAt: string;
  ratio: number;
  score: number;
  total: number;
};

export function ProgressChart({ sessions }: { sessions: SessionPoint[] }) {
  const data = sessions.map((session) => ({
    date: new Date(session.createdAt).toLocaleDateString("fr-FR", { month: "short", day: "numeric" }),
    ratio: Math.round(session.ratio * 100)
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
          <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              background: "#0f172a",
              border: "1px solid #334155",
              borderRadius: "12px"
            }}
          />
          <Line type="monotone" dataKey="ratio" stroke="#6366f1" strokeWidth={2.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
