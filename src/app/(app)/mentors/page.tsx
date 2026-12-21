"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type MentorRow = {
  user_id: string;
  headline: string;
  expertise: string[];
  availability: string | null;
  accepting: boolean;
  profiles: { full_name: string | null; username: string | null; avatar_url: string | null } | null;
};

export default function MentorsPage() {
  const { profile } = useProfile();
  const [mentors, setMentors] = useState<MentorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("mentor_profiles")
        .select("user_id, headline, expertise, availability, accepting, profiles!mentor_profiles_user_id_fkey(full_name, username, avatar_url)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) setError("Could not load mentors. Did you run the mentors SQL in Supabase? " + error.message);
      else setMentors(data as unknown as MentorRow[]);
      setLoading(false);
    }
    load();
  }, []);

  const term = search.trim().toLowerCase();
  const shown = mentors.filter((m) => {
    if (onlyOpen && !m.accepting) return false;
    if (!term) return true;
    const hay = ((m.profiles?.full_name ?? "") + " " + (m.profiles?.username ?? "") + " " + m.headline + " " + m.expertise.join(" ")).toLowerCase();
    return hay.includes(term);
  });
  const hasMine = mentors.some((m) => m.user_id === profile.id);

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Mentors</h1>
          <p className="mt-1 text-sm text-gray-400">Find an experienced person to guide you, and ask for their time.</p>
        </div>
        <Link href="/mentorship" className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5">My mentorship</Link>
      </div>

      <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
        Mentors are members who describe themselves. GlobalTechMedia does not verify their experience. Never share passwords or private details, and never pay a mentor. Report anyone who makes you uncomfortable.
      </p>

      {profile.role === "mentor" && !hasMine && !loading && (
        <div className="mt-4 rounded-2xl border border-violet-400/30 bg-violet-400/10 p-4">
          <p className="font-semibold text-violet-300">You have a Mentor / Professional account</p>
          <p className="mt-1 text-sm text-gray-300">Create your mentor profile so learners can find you.</p>
          <Link href="/mentorship" className="mt-2 inline-block rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Create mentor profile</Link>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={80}
          placeholder="Search by name, topic or skill..."
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111833] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Accepting requests
        </label>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <div className="mt-5 space-y-3">
        {loading && [0, 1, 2].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
        {!loading && !error && shown.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-sm text-gray-400">
            {term || onlyOpen ? "No mentors match your search." : "No mentors yet. Members with a Mentor / Professional account can create a mentor profile."}
          </div>
        )}
        {shown.map((m) => {
          const name = m.profiles?.full_name || m.profiles?.username || "Mentor";
          return (
            <Link key={m.user_id} href={"/mentors/" + m.user_id} className="block rounded-2xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
              <div className="flex items-start gap-3">
                <Avatar url={m.profiles?.avatar_url} name={name} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-white">{name}</p>
                    <span className={"rounded-full px-2 py-0.5 text-xs " + (m.accepting ? "bg-green-500/15 text-green-300" : "bg-white/10 text-gray-400")}>
                      {m.accepting ? "Accepting requests" : "Not accepting right now"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-gray-300">{m.headline}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.expertise.map((x) => (
                      <span key={x} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{x}</span>
                    ))}
                  </div>
                  {m.availability && <p className="mt-2 text-xs text-gray-400">Availability: {m.availability}</p>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}