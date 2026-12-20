"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Category = { id: number; slug: string; name: string };

export default function TopicsPage() {
  const { profile } = useProfile();
  const [cats, setCats] = useState<Category[]>([]);
  const [total, setTotal] = useState<Record<number, number>>({});
  const [week, setWeek] = useState<Record<number, number>>({});
  const [mine, setMine] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const [c, p, i] = await Promise.all([
        supabase.from("technology_categories").select("id, slug, name").order("id"),
        supabase.from("posts").select("category_id, created_at").limit(3000),
        supabase.from("user_interests").select("category_id").eq("user_id", profile.id),
      ]);
      if (c.error) {
        setError("Could not load the topics: " + c.error.message);
        setLoading(false);
        return;
      }
      setCats(c.data as Category[]);
      const t: Record<number, number> = {};
      const w: Record<number, number> = {};
      for (const r of (p.data ?? []) as { category_id: number; created_at: string }[]) {
        t[r.category_id] = (t[r.category_id] ?? 0) + 1;
        if (new Date(r.created_at).getTime() >= since) w[r.category_id] = (w[r.category_id] ?? 0) + 1;
      }
      setTotal(t);
      setWeek(w);
      if (!i.error) setMine(new Set((i.data ?? []).map((r: { category_id: number }) => r.category_id)));
      setLoading(false);
    }
    load();
  }, [profile.id]);

  const trending = cats
    .filter((c) => (week[c.id] ?? 0) > 0)
    .sort((a, b) => (week[b.id] ?? 0) - (week[a.id] ?? 0))
    .slice(0, 5);

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Topics</h1>
      <p className="mt-1 text-sm text-gray-400">Browse the technology areas on GlobalTechMedia and follow the ones you care about.</p>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {loading && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}
        </div>
      )}

      {!loading && trending.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-semibold">Trending this week</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {trending.map((c) => (
              <Link key={c.id} href={"/topics/" + c.slug} className="rounded-full border border-[#1877f2] bg-[#e7f3ff] px-4 py-1.5 text-sm font-medium text-[#1877f2] hover:opacity-80">
                {c.name} ({week[c.id]} new)
              </Link>
            ))}
          </div>
        </>
      )}

      {!loading && cats.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-semibold">All topics</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {cats.map((c) => (
              <Link key={c.id} href={"/topics/" + c.slug} className="rounded-2xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-white">{c.name}</p>
                  {mine.has(c.id) && <span className="shrink-0 rounded-full bg-[#e7f3ff] px-2 py-0.5 text-xs font-medium text-[#1877f2]">Following</span>}
                </div>
                <p className="mt-1 text-xs text-gray-400">
                  {total[c.id] ?? 0} post{(total[c.id] ?? 0) === 1 ? "" : "s"}
                  {(week[c.id] ?? 0) > 0 ? " - " + week[c.id] + " this week" : ""}
                </p>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}