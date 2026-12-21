"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type Person = { full_name: string | null; username: string | null; avatar_url: string | null } | null;
type Req = {
  id: string;
  student_id: string;
  mentor_id: string;
  topic: string;
  message: string;
  status: string;
  mentor_reply: string | null;
  created_at: string;
  student: Person;
  mentor: Person;
};

const COLS =
  "id, student_id, mentor_id, topic, message, status, mentor_reply, created_at, student:profiles!mentorship_requests_student_id_fkey(full_name, username, avatar_url), mentor:profiles!mentorship_requests_mentor_id_fkey(full_name, username, avatar_url)";

const nameOf = (p: Person) => p?.full_name || p?.username || "Member";
const label: Record<string, string> = { pending: "Waiting for a reply", accepted: "Accepted", declined: "Declined", cancelled: "Cancelled" };
const color: Record<string, string> = { pending: "#b45309", accepted: "#16a34a", declined: "#dc2626", cancelled: "#6b7280" };

export default function MentorshipPage() {
  const { profile } = useProfile();
  const isMentorAccount = profile.role === "mentor";

  const [sent, setSent] = useState<Req[]>([]);
  const [incoming, setIncoming] = useState<Req[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});

  const [hasProfile, setHasProfile] = useState(false);
  const [headline, setHeadline] = useState("");
  const [expertise, setExpertise] = useState("");
  const [experience, setExperience] = useState("");
  const [availability, setAvailability] = useState("");
  const [accepting, setAccepting] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [s, i, m] = await Promise.all([
      supabase.from("mentorship_requests").select(COLS).eq("student_id", profile.id).order("created_at", { ascending: false }).limit(100),
      supabase.from("mentorship_requests").select(COLS).eq("mentor_id", profile.id).order("created_at", { ascending: false }).limit(100),
      supabase.from("mentor_profiles").select("headline, expertise, experience, availability, accepting").eq("user_id", profile.id).maybeSingle(),
    ]);
    if (s.error) setError("Could not load your requests. Did you run the mentors SQL in Supabase? " + s.error.message);
    else setSent(s.data as unknown as Req[]);
    if (!i.error) setIncoming(i.data as unknown as Req[]);
    if (m.data) {
      setHasProfile(true);
      setHeadline(m.data.headline);
      setExpertise((m.data.expertise ?? []).join(", "));
      setExperience(m.data.experience ?? "");
      setAvailability(m.data.availability ?? "");
      setAccepting(Boolean(m.data.accepting));
    } else {
      setHasProfile(false);
    }
    setLoading(false);
  }, [profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileError("");
    setProfileMsg("");
    const h = headline.trim();
    const tags = expertise.split(",").map((x) => x.trim()).filter(Boolean);
    if (h.length < 5 || h.length > 120) return setProfileError("The headline must be 5 to 120 characters.");
    if (tags.length < 1) return setProfileError("Add at least one area of expertise, separated by commas.");
    if (tags.length > 10) return setProfileError("Please list at most 10 areas of expertise.");
    if (tags.some((x) => x.length > 30)) return setProfileError("Each area of expertise must be 30 characters or fewer.");
    if (experience.length > 1000) return setProfileError("Experience must be 1000 characters or fewer.");
    if (availability.length > 300) return setProfileError("Availability must be 300 characters or fewer.");
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.from("mentor_profiles").upsert(
      {
        user_id: profile.id,
        headline: h,
        expertise: tags,
        experience: experience.trim() || null,
        availability: availability.trim() || null,
        accepting,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    setSaving(false);
    if (error) return setProfileError("Could not save: " + error.message);
    setProfileMsg("Mentor profile saved.");
    await load();
  }

  async function removeProfile() {
    if (!window.confirm("Remove your mentor profile? Existing requests stay, but new ones cannot be sent.")) return;
    const supabase = createClient();
    const { error } = await supabase.from("mentor_profiles").delete().eq("user_id", profile.id);
    if (error) return setProfileError("Could not remove it: " + error.message);
    setHeadline("");
    setExpertise("");
    setExperience("");
    setAvailability("");
    setProfileMsg("Mentor profile removed.");
    await load();
  }

  async function respond(r: Req, accept: boolean) {
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("respond_to_mentorship", { p_request: r.id, p_accept: accept, p_reply: replies[r.id] ?? "" });
    if (error) return setError(error.message);
    await load();
  }

  async function cancel(r: Req) {
    if (!window.confirm("Cancel this request?")) return;
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("cancel_mentorship", { p_request: r.id });
    if (error) return setError(error.message);
    await load();
  }

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";
  const pendingIn = incoming.filter((r) => r.status === "pending");
  const doneIn = incoming.filter((r) => r.status !== "pending");
  const badge = (s: string) => (
    <span className="rounded-full border px-2 py-0.5 text-xs font-medium" style={{ color: color[s], borderColor: color[s] }}>{label[s] ?? s}</span>
  );

  return (
    <div className="max-w-3xl">
      <Link href="/mentors" className="text-sm text-gray-400 hover:text-white">&larr; All mentors</Link>
      <h1 className="mt-3 text-3xl font-bold">My mentorship</h1>
      <p className="mt-1 text-sm text-gray-400">Requests you sent, and, if you are a mentor, requests from learners.</p>
      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      {isMentorAccount ? (
        <form onSubmit={saveProfile} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <h2 className="font-semibold text-blue-300">{hasProfile ? "Your mentor profile" : "Create your mentor profile"}</h2>
          <p className="text-xs text-gray-400">Visible to every logged-in member. Write only what you are happy to share publicly.</p>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={120} placeholder="Headline, for example: Backend engineer helping beginners" className={input} />
          <input value={expertise} onChange={(e) => setExpertise(e.target.value)} placeholder="Areas of expertise, separated by commas (for example: Python, APIs, careers)" className={input} />
          <textarea value={experience} onChange={(e) => setExperience(e.target.value)} rows={4} maxLength={1000} placeholder="Your experience (optional)" className={input} />
          <input value={availability} onChange={(e) => setAvailability(e.target.value)} maxLength={300} placeholder="Availability, for example: two evenings a week (optional)" className={input} />
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input type="checkbox" checked={accepting} onChange={(e) => setAccepting(e.target.checked)} /> I am accepting new requests
          </label>
          {profileError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{profileError}</p>}
          {profileMsg && <p className="rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{profileMsg}</p>}
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={saving} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
              {saving ? "Saving..." : "Save mentor profile"}
            </button>
            {hasProfile && (
              <>
                <Link href={"/mentors/" + profile.id} className="text-sm text-[#1877f2] hover:underline">View my mentor page</Link>
                <button type="button" onClick={removeProfile} className="text-sm text-red-300 hover:text-red-200">Remove</button>
              </>
            )}
          </div>
        </form>
      ) : (
        <p className="mt-6 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-400">
          Mentor profiles are for Mentor / Professional accounts. To ask for mentorship, open a mentor on the <Link href="/mentors" className="text-[#1877f2] hover:underline">Mentors page</Link>.
        </p>
      )}

      {isMentorAccount && (
        <>
          <h2 className="mt-8 text-xl font-semibold">Requests for you ({pendingIn.length} waiting)</h2>
          <div className="mt-3 space-y-3">
            {loading && <div className="skeleton h-24 rounded-2xl" />}
            {!loading && incoming.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111833] p-6 text-center text-sm text-gray-400">No requests yet.</div>
            )}
            {pendingIn.map((r) => (
              <div key={r.id} className="rounded-2xl border border-white/10 bg-[#111833] p-4">
                <div className="flex items-center gap-3">
                  <Avatar url={r.student?.avatar_url} name={nameOf(r.student)} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link href={"/members/" + r.student_id} className="font-medium text-white hover:underline">{nameOf(r.student)}</Link>
                    <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                  {badge(r.status)}
                </div>
                <p className="mt-3 text-sm font-medium text-white">Topic: {r.topic}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-300">{r.message}</p>
                <textarea
                  value={replies[r.id] ?? ""}
                  onChange={(e) => setReplies({ ...replies, [r.id]: e.target.value })}
                  rows={2}
                  maxLength={500}
                  placeholder="A short reply (optional)"
                  className={"mt-3 " + input}
                />
                <div className="mt-3 flex gap-3 text-sm">
                  <button onClick={() => respond(r, true)} className="rounded-lg bg-green-500/20 px-4 py-1.5 font-medium text-green-700 hover:bg-green-500/30">Accept</button>
                  <button onClick={() => respond(r, false)} className="rounded-lg bg-red-500/20 px-4 py-1.5 font-medium text-red-700 hover:bg-red-500/30">Decline</button>
                </div>
              </div>
            ))}
            {doneIn.map((r) => (
              <div key={r.id} className="rounded-xl border border-white/10 bg-[#111833] p-4">
                <div className="flex items-center justify-between gap-3">
                  <Link href={"/members/" + r.student_id} className="font-medium text-white hover:underline">{nameOf(r.student)}</Link>
                  {badge(r.status)}
                </div>
                <p className="mt-1 text-sm text-gray-300">Topic: {r.topic}</p>
                {r.mentor_reply && <p className="mt-1 text-xs text-gray-400">Your reply: {r.mentor_reply}</p>}
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-8 text-xl font-semibold">Requests you sent</h2>
      <div className="mt-3 space-y-3">
        {!loading && sent.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-6 text-center text-sm text-gray-400">
            You have not asked anyone yet. Browse the <Link href="/mentors" className="text-[#1877f2] hover:underline">mentors</Link>.
          </div>
        )}
        {sent.map((r) => (
          <div key={r.id} className="rounded-2xl border border-white/10 bg-[#111833] p-4">
            <div className="flex items-center gap-3">
              <Avatar url={r.mentor?.avatar_url} name={nameOf(r.mentor)} size={36} />
              <div className="min-w-0 flex-1">
                <Link href={"/mentors/" + r.mentor_id} className="font-medium text-white hover:underline">{nameOf(r.mentor)}</Link>
                <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
              </div>
              {badge(r.status)}
            </div>
            <p className="mt-3 text-sm font-medium text-white">Topic: {r.topic}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-gray-300">{r.message}</p>
            {r.mentor_reply && (r.status === "accepted" || r.status === "declined") && (
              <p className="mt-3 rounded-lg bg-[#f0f2f5] px-3 py-2 text-sm text-gray-300">Reply from {nameOf(r.mentor)}: {r.mentor_reply}</p>
            )}
            {r.status === "accepted" && (
              <p className="mt-3 text-sm text-gray-300">
                Accepted. To talk, send them a message request in <Link href="/messages" className="text-[#1877f2] hover:underline">Messages</Link>. Keep the conversation on topic and never share private details.
              </p>
            )}
            {r.status === "pending" && (
              <button onClick={() => cancel(r)} className="mt-3 text-sm text-red-300 hover:text-red-200">Cancel request</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}