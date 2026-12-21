"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { tracks } from "@/lib/roadmaps";
import { quizzes } from "@/lib/quizzes";

export default function QuizIndexPage() {
  const { profile } = useProfile();
  const [best, setBest] = useState<Record<string, { score: number; total: number }>>({});
  const [note, setNote] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase.from("quiz_attempts").select("track, score, total").eq("user_id", profile.id).limit(1000);
      if (error) {
        setNote("Your scores cannot be saved or shown yet. You can still take every quiz.");
        return;
      }
      const b: Record<string, { score: number; total: number }> = {};
      for (const r of (data ?? []) as { track: string; score: number; total: number }[]) {
        if (!b[r.track] || r.score / r.total > b[r.track].score / b[r.track].total) b[r.track] = { score: r.score, total: r.total };
      }
      setBest(b);
    }
    load();
  }, [profile.id]);

  const list = tracks.filter((t) => quizzes[t.slug]);

  return (
    <div className="max-w-3xl">
      <Link href="/learning" className="text-sm text-gray-400 hover:text-white">&larr; Back to Learning &amp; Roadmaps</Link>
      <h1 className="mt-3 text-3xl font-bold">Skill quizzes</h1>
      <p className="mt-1 text-sm text-gray-400">A short self-check for each roadmap. You can retake any quiz. Your best score is saved.</p>
      {note && <p className="mt-4 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">{note}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {list.map((t) => {
          const b = best[t.slug];
          return (
            <Link key={t.slug} href={"/learning/quiz/" + t.slug} className="rounded-2xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
              <p className="font-semibold text-white">{t.title}</p>
              <p className="mt-1 text-xs text-gray-400">{quizzes[t.slug].length} questions</p>
              <p className="mt-2 text-sm">
                {b ? <span className="font-medium text-[#1877f2]">Best score: {b.score} of {b.total}</span> : <span className="text-gray-400">Not taken yet</span>}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}