"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type SavedPost = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  profiles: { full_name: string | null; username: string | null } | null;
  technology_categories: { name: string } | null;
};
type SavedEvent = { id: string; title: string; start_date: string; format: string; location: string | null };
type SavedJob = {
  id: string;
  title: string;
  location: string | null;
  work_mode: string;
  deadline: string | null;
  companies: { name: string; slug: string } | null;
};
type Tab = "posts" | "events" | "jobs";

export default function SavedPage() {
  const { profile } = useProfile();
  const [tab, setTab] = useState<Tab>("posts");
  const [posts, setPosts] = useState<SavedPost[]>([]);
  const [events, setEvents] = useState<SavedEvent[]>([]);
  const [jobs, setJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    setError("");
    const [b, es, js] = await Promise.all([
      supabase.from("bookmarks").select("post_id").order("created_at", { ascending: false }).limit(100),
      supabase.from("event_saves").select("event_id").limit(100),
      supabase.from("job_saves").select("job_id").limit(100),
    ]);
    const problems: string[] = [];
    if (b.error) problems.push("posts: " + b.error.message);
    if (es.error) problems.push("events: " + es.error.message);
    if (js.error) problems.push("jobs: " + js.error.message);
    if (problems.length > 0) setError("Some saved items could not be loaded (" + problems.join("; ") + ")");

    const postIds = (b.data ?? []).map((r: { post_id: string }) => r.post_id);
    const eventIds = (es.data ?? []).map((r: { event_id: string }) => r.event_id);
    const jobIds = (js.data ?? []).map((r: { job_id: string }) => r.job_id);

    const [p, e, j] = await Promise.all([
      postIds.length > 0
        ? supabase
            .from("posts")
            .select("id, title, body, created_at, profiles!posts_author_id_fkey(full_name, username), technology_categories(name)")
            .in("id", postIds)
        : Promise.resolve({ data: [], error: null }),
      eventIds.length > 0
        ? supabase.from("events").select("id, title, start_date, format, location").in("id", eventIds).order("start_date", { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      jobIds.length > 0
        ? supabase.from("jobs").select("id, title, location, work_mode, deadline, companies(name, slug)").in("id", jobIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    setPosts((p.data ?? []) as unknown as SavedPost[]);
    setEvents((e.data ?? []) as unknown as SavedEvent[]);
    setJobs((j.data ?? []) as unknown as SavedJob[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function unsave(table: "bookmarks" | "event_saves" | "job_saves", column: "post_id" | "event_id" | "job_id", id: string) {
    setError("");
    const supabase = createClient();
    const { error } = await supabase.from(table).delete().eq(column, id).eq("user_id", profile.id);
    if (error) return setError("Could not remove it: " + error.message);
    await load();
  }

  const tabButton = (key: Tab, label: string, count: number) => (
    <button
      key={key}
      onClick={() => setTab(key)}
      className={"px-5 py-2.5 text-sm font-medium border-b-[3px] " + (tab === key ? "border-[#1877f2] text-[#1877f2]" : "border-transparent text-gray-400 hover:bg-white/5")}
    >
      {label} ({count})
    </button>
  );

  const empty = (text: string) => (
    <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-sm text-gray-400">{text}</div>
  );

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Saved</h1>
      <p className="mt-1 text-sm text-gray-400">Everything you saved, in one place. Only you can see this.</p>

      <div className="mt-5 flex border-b border-white/10">
        {tabButton("posts", "Posts", posts.length)}
        {tabButton("events", "Events", events.length)}
        {tabButton("jobs", "Jobs", jobs.length)}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <div className="mt-4 space-y-3">
        {loading && [0, 1, 2].map((i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}

        {!loading && tab === "posts" && (
          <>
            {posts.length === 0 && empty("No saved posts yet. Tap Save under a post in the Tech Feed.")}
            {posts.map((p) => (
              <div key={p.id} className="rounded-xl border border-white/10 bg-[#111833] p-4">
                <p className="text-xs text-gray-400">
                  {p.profiles?.full_name || p.profiles?.username || "Member"}
                  {p.technology_categories ? " - " + p.technology_categories.name : ""} - {new Date(p.created_at).toLocaleDateString()}
                </p>
                <Link href={"/posts/" + p.id} className="mt-1 block font-medium text-white hover:underline">{p.title}</Link>
                <p className="mt-1 line-clamp-2 text-sm text-gray-300">{p.body}</p>
                <div className="mt-3 flex gap-4 text-sm">
                  <Link href={"/posts/" + p.id} className="text-[#1877f2] hover:underline">Open</Link>
                  <button onClick={() => unsave("bookmarks", "post_id", p.id)} className="text-gray-400 hover:text-red-300">Unsave</button>
                </div>
              </div>
            ))}
          </>
        )}

        {!loading && tab === "events" && (
          <>
            {events.length === 0 && empty("No saved events yet. Tap Save on an event in Hackathons & Events.")}
            {events.map((e) => (
              <div key={e.id} className="rounded-xl border border-white/10 bg-[#111833] p-4">
                <p className="font-medium text-white">{e.title}</p>
                <p className="mt-1 text-sm text-[#1877f2]">{new Date(e.start_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
                <p className="text-xs text-gray-400">{e.format}{e.location ? " - " + e.location : ""}</p>
                <div className="mt-3 flex gap-4 text-sm">
                  <Link href="/events" className="text-[#1877f2] hover:underline">See details</Link>
                  <button onClick={() => unsave("event_saves", "event_id", e.id)} className="text-gray-400 hover:text-red-300">Unsave</button>
                </div>
              </div>
            ))}
          </>
        )}

        {!loading && tab === "jobs" && (
          <>
            {jobs.length === 0 && empty("No saved jobs yet. Tap Save on a listing in Jobs & Internships.")}
            {jobs.map((j) => (
              <div key={j.id} className="rounded-xl border border-white/10 bg-[#111833] p-4">
                <p className="font-medium text-white">{j.title}</p>
                <p className="mt-1 text-sm text-gray-400">
                  {j.companies ? <Link href={"/companies/" + j.companies.slug} className="text-[#1877f2] hover:underline">{j.companies.name}</Link> : "Company"}
                  {j.location ? " - " + j.location : ""} - {j.work_mode}
                </p>
                {j.deadline && <p className="text-xs text-gray-400">Apply by {new Date(j.deadline).toLocaleDateString()}</p>}
                <div className="mt-3 flex gap-4 text-sm">
                  <Link href="/jobs" className="text-[#1877f2] hover:underline">See details</Link>
                  <button onClick={() => unsave("job_saves", "job_id", j.id)} className="text-gray-400 hover:text-red-300">Unsave</button>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}