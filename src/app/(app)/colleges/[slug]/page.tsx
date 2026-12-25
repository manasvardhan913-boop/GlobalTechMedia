"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type College = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website: string | null;
  location: string | null;
  verified: boolean;
  created_by: string;
};
type Stats = { members: number; posts_30d: number; projects: number; challenge_registrations: number; companies_engaged: number; events_organized: number };
type Student = { student_id: string; joined_at: string; profiles: { full_name: string | null; username: string | null; avatar_url: string | null } | null };
type EventRow = { id: string; title: string; start_date: string; format: string };

function validUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function CollegePage() {
  const params = useParams();
  const slug = String(params.slug);
  const { profile } = useProfile();

  const [college, setCollege] = useState<College | null>(null);
  const [count, setCount] = useState(0);
  const [isRep, setIsRep] = useState(false);
  const [joinedHere, setJoinedHere] = useState(false);
  const [joinedElsewhere, setJoinedElsewhere] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [roster, setRoster] = useState<Student[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [desc, setDesc] = useState("");
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [editError, setEditError] = useState("");
  const [editMsg, setEditMsg] = useState("");

  const load = useCallback(async () => {
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) {
      setStatus("missing");
      return;
    }
    const supabase = createClient();
    const c = await supabase
      .from("colleges")
      .select("id, name, slug, description, website, location, verified, created_by")
      .eq("slug", slug)
      .maybeSingle();
    if (c.error) {
      setError(c.error.message);
      setStatus("error");
      return;
    }
    if (!c.data) {
      setStatus("missing");
      return;
    }
    const col = c.data as College;
    const [cnt, repRes, myRes, ev] = await Promise.all([
      supabase.rpc("college_member_count", { p_college: col.id }),
      supabase.from("college_members").select("user_id").eq("college_id", col.id).eq("user_id", profile.id).maybeSingle(),
      supabase.from("college_students").select("college_id").eq("student_id", profile.id).maybeSingle(),
      supabase
        .from("events")
        .select("id, title, start_date, format")
        .eq("organizer_id", col.created_by)
        .gte("start_date", new Date().toISOString())
        .order("start_date", { ascending: true })
        .limit(5),
    ]);
    const rep = Boolean(repRes.data);
    const myCollege = (myRes.data as { college_id: string } | null)?.college_id ?? null;
    setCollege(col);
    setCount(Number(cnt.data ?? 0));
    setIsRep(rep);
    setJoinedHere(myCollege === col.id);
    setJoinedElsewhere(myCollege !== null && myCollege !== col.id);
    setEvents((ev.data ?? []) as EventRow[]);
    if (rep) {
      const [s, r] = await Promise.all([
        supabase.rpc("college_stats", { p_college: col.id }),
        supabase
          .from("college_students")
          .select("student_id, joined_at, profiles!college_students_student_id_fkey(full_name, username, avatar_url)")
          .eq("college_id", col.id)
          .order("joined_at", { ascending: false })
          .limit(200),
      ]);
      setStats(s.error ? null : (s.data as Stats));
      setRoster(r.error ? [] : (r.data as unknown as Student[]));
    }
    setStatus("ready");
  }, [slug, profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function join() {
    if (!college) return;
    const ok = window.confirm(
      "Join " + college.name + "?\n\nThe college's representative will see your name, username and photo on its member list, and your posts, projects and challenge registrations will count in the college's group totals. You can leave at any time."
    );
    if (!ok) return;
    setActionError("");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("college_students").insert({ college_id: college.id, student_id: profile.id });
    setBusy(false);
    if (error) return setActionError(error.code === "23505" ? "You already belong to a college. Leave it first." : "Could not join: " + error.message);
    await load();
  }

  async function leave() {
    if (!college) return;
    if (!window.confirm("Leave " + college.name + "? You will be removed from its member list and from its totals.")) return;
    setActionError("");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("college_students").delete().eq("college_id", college.id).eq("student_id", profile.id);
    setBusy(false);
    if (error) return setActionError("Could not leave: " + error.message);
    await load();
  }

  function startEdit() {
    if (!college) return;
    setDesc(college.description ?? "");
    setWebsite(college.website ?? "");
    setLocation(college.location ?? "");
    setEditError("");
    setEditMsg("");
    setEditing(true);
  }

  async function saveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!college) return;
    setEditError("");
    const w = website.trim();
    if (desc.length > 1000) return setEditError("The description must be 1000 characters or fewer.");
    if (location.length > 100) return setEditError("The location must be 100 characters or fewer.");
    if (w && !validUrl(w)) return setEditError("The website must start with http:// or https://");
    const supabase = createClient();
    const { data, error } = await supabase
      .from("colleges")
      .update({ description: desc.trim() || null, website: w || null, location: location.trim() || null })
      .eq("id", college.id)
      .select("id");
    if (error || !data || data.length === 0) return setEditError(error?.message ?? "You are not allowed to edit this college.");
    setEditing(false);
    setEditMsg("College details saved.");
    await load();
  }

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  if (status === "loading") return <div className="skeleton h-48 rounded-2xl" />;
  if (status === "error") return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load this college: {error}</p>;
  if (status === "missing" || !college) {
    return (
      <div>
        <p className="text-gray-300">This college page does not exist.</p>
        <Link href="/colleges" className="mt-3 inline-block text-violet-400 hover:underline">Back to colleges</Link>
      </div>
    );
  }

  const stat = (label: string, value: number | undefined) => (
    <div className="rounded-xl border border-white/10 bg-[#0b1020] p-3 text-center">
      <p className="text-2xl font-bold text-white">{value === undefined ? "-" : value}</p>
      <p className="mt-0.5 text-xs text-gray-400">{label}</p>
    </div>
  );

  return (
    <div className="max-w-3xl">
      <Link href="/colleges" className="text-sm text-gray-400 hover:text-white">&larr; All colleges</Link>

      <div className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold">{college.name}</h1>
            <span className={"mt-2 inline-block rounded-full border px-3 py-0.5 text-xs " + (college.verified ? "border-green-400/30 bg-green-400/10 text-green-300" : "border-white/10 text-gray-400")}>
              {college.verified ? "Verified college" : "Not verified yet"}
            </span>
          </div>
          {!isRep && profile.role === "student" && (
            joinedHere ? (
              <button onClick={leave} disabled={busy} className="rounded-lg border border-white/20 px-5 py-2 text-sm text-gray-200 hover:bg-white/5 disabled:opacity-50">Leave this college</button>
            ) : (
              <button onClick={join} disabled={busy || joinedElsewhere} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
                Join this college
              </button>
            )
          )}
        </div>
        {college.location && <p className="mt-4 text-sm text-gray-400">Location: {college.location}</p>}
        {college.website && (
          <p className="mt-1 text-sm">
            <a href={college.website} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-blue-300 hover:underline">{college.website}</a>
          </p>
        )}
        {college.description && <p className="mt-4 whitespace-pre-wrap text-gray-300">{college.description}</p>}
        <p className="mt-4 text-xs text-gray-500">{count} student{count === 1 ? "" : "s"} joined</p>
        {joinedElsewhere && !isRep && <p className="mt-3 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">You already belong to another college. Leave it first to join this one.</p>}
        {!isRep && profile.role !== "student" && <p className="mt-3 text-xs text-gray-500">Only student accounts can join a college.</p>}
        {actionError && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{actionError}</p>}
        {editMsg && <p className="mt-3 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{editMsg}</p>}
        {isRep && !editing && (
          <button onClick={startEdit} className="mt-4 rounded-lg border border-white/20 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/5">Edit details</button>
        )}
        {isRep && editing && (
          <form onSubmit={saveEdit} className="mt-4 space-y-3 border-t border-white/10 pt-4">
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} maxLength={1000} placeholder="Description" className={input} />
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Website (https://...)" className={input} />
            <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} placeholder="Location" className={input} />
            {editError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{editError}</p>}
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90">Save</button>
              <button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-300 hover:bg-white/5">Cancel</button>
            </div>
          </form>
        )}
      </div>

      {isRep && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <h2 className="text-xl font-semibold">College dashboard</h2>
          <p className="mt-1 text-xs text-gray-400">Group totals for the students who chose to join. Only you and the platform team can see this page. It never shows emails, messages or private details.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stat("Students joined", stats?.members)}
            {stat("Posts in the last 30 days", stats?.posts_30d)}
            {stat("Projects published", stats?.projects)}
            {stat("Challenge registrations", stats?.challenge_registrations)}
            {stat("Companies engaged", stats?.companies_engaged)}
            {stat("Events you organized", stats?.events_organized)}
          </div>
          {!stats && <p className="mt-3 text-sm text-yellow-200">The totals could not be loaded. Did you run the colleges SQL in Supabase?</p>}

          <h3 className="mt-6 font-semibold text-white">Students who joined ({roster.length})</h3>
          <div className="mt-2 space-y-2">
            {roster.length === 0 && <p className="text-sm text-gray-400">No students have joined yet. Share this page with your students.</p>}
            {roster.map((s) => {
              const n = s.profiles?.full_name || s.profiles?.username || "Student";
              return (
                <Link key={s.student_id} href={"/members/" + s.student_id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#0b1020] p-2 hover:border-violet-400/50">
                  <Avatar url={s.profiles?.avatar_url} name={n} size={32} />
                  <span className="min-w-0 flex-1 truncate text-sm text-white">{n}{s.profiles?.username ? " (@" + s.profiles.username + ")" : ""}</span>
                  <span className="shrink-0 text-xs text-gray-400">joined {new Date(s.joined_at).toLocaleDateString()}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <h2 className="mt-8 text-xl font-semibold">Upcoming events</h2>
      <div className="mt-3 space-y-2">
        {events.length === 0 && <div className="rounded-2xl border border-white/10 bg-[#111833] p-5 text-sm text-gray-400">No upcoming events from this college.</div>}
        {events.map((e) => (
          <Link key={e.id} href="/events" className="block rounded-xl border border-white/10 bg-[#111833] p-3 hover:border-violet-400/50">
            <p className="text-sm font-medium text-white">{e.title}</p>
            <p className="mt-0.5 text-xs text-gray-400">{new Date(e.start_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} - {e.format}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}