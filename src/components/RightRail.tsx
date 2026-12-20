"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import TopHelpersCard from "@/components/TopHelpersCard";

type EventRow = { id: string; title: string; start_date: string };
type CompanyRow = { id: string; name: string; slug: string; verified: boolean };

export default function RightRail() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const [e, c] = await Promise.all([
        supabase
          .from("events")
          .select("id, title, start_date")
          .gte("start_date", new Date().toISOString())
          .order("start_date", { ascending: true })
          .limit(3),
        supabase
          .from("companies")
          .select("id, name, slug, verified")
          .order("verified", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(4),
      ]);
      setEvents((e.data ?? []) as EventRow[]);
      setCompanies((c.data ?? []) as CompanyRow[]);
      setReady(true);
    }
    load();
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-[#111833] p-4">
        <h3 className="font-semibold text-white">Upcoming events</h3>
        <div className="mt-3 space-y-1">
          {ready && events.length === 0 && <p className="text-sm text-gray-400">No upcoming events yet.</p>}
          {events.map((ev) => (
            <Link key={ev.id} href="/events" className="block rounded-lg p-2 hover:bg-white/5">
              <p className="text-sm font-medium text-white">{ev.title}</p>
              <p className="text-xs text-gray-400">
                {new Date(ev.start_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111833] p-4">
        <h3 className="font-semibold text-white">Companies</h3>
        <div className="mt-3 space-y-1">
          {ready && companies.length === 0 && <p className="text-sm text-gray-400">No companies yet.</p>}
          {companies.map((c) => (
            <Link key={c.id} href={"/companies/" + c.slug} className="flex items-center justify-between rounded-lg p-2 hover:bg-white/5">
              <span className="truncate text-sm text-white">{c.name}</span>
              {c.verified && <span className="ml-2 shrink-0 text-xs text-green-300">Verified</span>}
            </Link>
          ))}
        </div>
      </div>

      <TopHelpersCard />

      <p className="px-2 text-xs text-gray-500">
        <Link href="/privacy" className="hover:underline">Privacy</Link> -{" "}
        <Link href="/terms" className="hover:underline">Terms</Link> - GlobalTechMedia
      </p>
    </div>
  );
}