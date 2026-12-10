"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type EventRow = {
  id: string;
  title: string;
  format: string;
  start_date: string;
  end_date: string | null;
  verified: boolean;
  event_registrations: { user_id: string }[];
};

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export default function EventsCalendarPage() {
  const { profile } = useProfile();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(keyOf(today));

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("events")
        .select("id, title, format, start_date, end_date, verified, event_registrations(user_id)")
        .order("start_date", { ascending: true })
        .limit(500);
      if (error) setError("Could not load events: " + error.message);
      else setEvents(data as unknown as EventRow[]);
      setLoading(false);
    }
    load();
  }, []);

  const byDay = useMemo(() => {
    const map: Record<string, EventRow[]> = {};
    for (const ev of events) {
      const start = new Date(ev.start_date);
      const end = ev.end_date ? new Date(ev.end_date) : start;
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      let guard = 0;
      while (d <= end && guard < 60) {
        const k = keyOf(d);
        (map[k] = map[k] ?? []).push(ev);
        d.setDate(d.getDate() + 1);
        guard++;
      }
    }
    return map;
  }, [events]);

  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  function shift(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelected(null);
  }

  const todayKey = keyOf(today);
  const selectedEvents = selected ? byDay[selected] ?? [] : [];

  return (
    <div className="max-w-3xl">
      <Link href="/events" className="text-sm text-gray-400 hover:text-white">&larr; Back to the events list</Link>
      <h1 className="mt-3 text-3xl font-bold">Events calendar</h1>

      <div className="mt-6 flex items-center justify-between">
        <button onClick={() => shift(-1)} className="rounded-lg border border-white/20 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/5">Previous</button>
        <p className="text-lg font-semibold">{first.toLocaleString([], { month: "long", year: "numeric" })}</p>
        <button onClick={() => shift(1)} className="rounded-lg border border-white/20 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/5">Next</button>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="mt-4 text-gray-400">Loading...</p>}

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-gray-500">
        {dayNames.map((n) => (
          <div key={n}>{n}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={"e" + i} />;
          const k = year + "-" + pad(month + 1) + "-" + pad(day);
          const list = byDay[k] ?? [];
          const mine = list.some((ev) => ev.event_registrations.some((r) => r.user_id === profile.id));
          const isSel = selected === k;
          return (
            <button
              key={k}
              onClick={() => setSelected(k)}
              className={
                "flex h-14 flex-col items-center justify-start rounded-lg border p-1 text-sm " +
                (isSel ? "border-violet-400 bg-violet-400/10 " : "border-white/10 bg-[#111833] hover:border-violet-400/40 ") +
                (k === todayKey ? "text-blue-300" : "text-gray-200")
              }
            >
              <span>{day}</span>
              {list.length > 0 && (
                <span className={"mt-1 rounded-full px-1.5 text-[10px] font-semibold " + (mine ? "bg-green-500/30 text-green-200" : "bg-violet-500/40 text-white")}>
                  {list.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-gray-500">A green number means you are registered for an event on that day.</p>

      {selected && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">{new Date(selected + "T00:00:00").toLocaleDateString([], { dateStyle: "full" })}</h2>
          <div className="mt-3 space-y-3">
            {selectedEvents.length === 0 && <p className="text-sm text-gray-400">No events on this day.</p>}
            {selectedEvents.map((ev) => {
              const registered = ev.event_registrations.some((r) => r.user_id === profile.id);
              return (
                <div key={ev.id} className="rounded-xl border border-white/10 bg-[#111833] p-4">
                  <p className="font-medium text-white">{ev.title}</p>
                  <p className="mt-1 text-xs text-gray-400">
                    {new Date(ev.start_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} - {ev.format} -{" "}
                    {ev.verified ? <span className="text-green-300">Verified event</span> : "Not verified"}
                    {registered && <span className="ml-2 text-green-300">You are registered</span>}
                  </p>
                  <Link href="/events" className="mt-2 inline-block text-sm text-blue-300 hover:underline">See details and register</Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}