"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { tracks, Level } from "@/lib/roadmaps";

const levels: { value: Level; label: string }[] = [
  { value: "beginner", label: "Beginner concepts" },
  { value: "intermediate", label: "Intermediate concepts" },
  { value: "advanced", label: "Advanced concepts" },
];

export default function LearningPage() {
  const { profile } = useProfile();
  const [slug, setSlug] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.from("learning_progress").select("track, module_key");
    if (error) {
      setError("Could not load your progress. Did you run the learning SQL in Supabase? " + error.message);
    } else {
      setDone(new Set((data ?? []).map((r: { track: string; module_key: string }) => r.track + ":" + r.module_key)));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(track: string, key: string) {
    setError("");
    const supabase = createClient();
    const id = track + ":" + key;
    const next = new Set(done);
    if (done.has(id)) {
      const { error } = await supabase.from("learning_progress").delete().eq("track", track).eq("module_key", key).eq("user_id", profile.id);
      if (error) return setError("Could not save: " + error.message);
      next.delete(id);
    } else {
      const { error } = await supabase.from("learning_progress").insert({ user_id: profile.id, track, module_key: key });
      if (error) return setError("Could not save: " + error.message);
      next.add(id);
    }
    setDone(next);
  }

  const track = tracks.find((t) => t.slug === slug) ?? null;
  const countDone = (t: (typeof tracks)[number]) => t.modules.filter((m) => done.has(t.slug + ":" + m.key)).length;

  if (!track) {
    return (
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold">Learning &amp; Roadmaps</h1>
        <p className="mt-1 text-sm text-gray-400">Choose a technology and follow a step-by-step path. Your progress is saved.</p>
        <a href="/learning/quiz" className="mt-1 inline-block text-sm text-[#1877f2] hover:underline">All skill quizzes</a>
        {error && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {tracks.map((t) => {
            const n = countDone(t);
            const pct = Math.round((n / t.modules.length) * 100);
            return (
              <button key={t.slug} onClick={() => setSlug(t.slug)} className="rounded-2xl border border-white/10 bg-[#111833] p-5 text-left hover:border-violet-400/50">
                <h2 className="text-lg font-semibold text-white">{t.title}</h2>
                <p className="mt-2 text-sm text-gray-400">{t.intro}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: (loading ? 0 : pct) + "%" }} />
                </div>
                <p className="mt-2 text-xs text-gray-400">{loading ? "Loading..." : n + " of " + t.modules.length + " modules done"}</p>
              </button>
            );
          })}
        </div>
        <p className="mt-6 rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
          More roadmaps (cybersecurity, robotics, cloud computing and others) will be added over time.
        </p>
      </div>
    );
  }

  const n = countDone(track);
  const pct = Math.round((n / track.modules.length) * 100);

  return (
    <div className="max-w-3xl">
      <button onClick={() => setSlug(null)} className="text-sm text-gray-400 hover:text-white">&larr; All roadmaps</button>
      <h1 className="mt-3 text-3xl font-bold">{track.title}</h1>
      <p className="mt-2 text-gray-300">{track.intro}</p>
      <p className="mt-2 text-sm text-gray-400">Prerequisites: {track.prerequisites}</p>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: pct + "%" }} />
      </div>
      <p className="mt-2 text-xs text-gray-400">{n} of {track.modules.length} modules done ({pct}%)</p>

      <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
        This roadmap was written by the GlobalTechMedia team as a starting point. It is not a certificate or a guarantee. Check the official sources below for the latest details.
      </p>
      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      {levels.map((lv) => (
        <div key={lv.value} className="mt-8">
          <h2 className="text-xl font-semibold">{lv.label}</h2>
          <div className="mt-3 space-y-3">
            {track.modules.filter((m) => m.level === lv.value).map((m) => {
              const isDone = done.has(track.slug + ":" + m.key);
              return (
                <div key={m.key} className={"rounded-2xl border p-4 " + (isDone ? "border-green-400/30 bg-green-400/5" : "border-white/10 bg-[#111833]")}>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" checked={isDone} onChange={() => toggle(track.slug, m.key)} className="mt-1" />
                    <span>
                      <span className="block font-medium text-white">{m.title}</span>
                      <span className="mt-1 block text-sm text-gray-300">{m.text}</span>
                      <span className="mt-2 block text-sm text-blue-300">Practice: {m.exercise}</span>
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <div className="mt-8 rounded-2xl border border-white/10 bg-[#111833] p-5">
        <h2 className="text-xl font-semibold">Check your skills</h2>
        <p className="mt-1 text-sm text-gray-400">A short quiz on this roadmap. Your best score is saved so you can see your progress.</p>
        <a href={"/learning/quiz/" + track.slug} className="mt-3 inline-block rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90">Take the skill quiz</a>
      </div>

      <h2 className="mt-8 text-xl font-semibold">Recommended learning resources</h2>
      <div className="mt-3 space-y-2">
        {track.resources.map((r) => (
          <p key={r.url} className="text-sm text-gray-300">
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">{r.name}</a> - {r.note}
          </p>
        ))}
      </div>

      <h2 className="mt-8 text-xl font-semibold">Projects to build</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-gray-300">
        {track.projects.map((p) => <li key={p}>{p}</li>)}
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Career pathways</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {track.careers.map((c) => (
          <span key={c} className="rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-xs text-violet-300">{c}</span>
        ))}
      </div>
    </div>
  );
}