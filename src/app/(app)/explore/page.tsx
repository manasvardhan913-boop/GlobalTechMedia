"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { tracks } from "@/lib/roadmaps";

type Hit = { id: string; title: string; sub?: string; href?: string };
type Results = { label: string; hits: Hit[] }[];

export default function ExplorePage() {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState("");

  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const clean = term.trim().replace(/[%_,()*\\]/g, " ").replace(/\s+/g, " ").trim();
    if (clean.length < 2) {
      setError("Please type at least 2 letters to search.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const like = (cols: string[]) => cols.map((c) => c + ".ilike.%" + clean + "%").join(",");

    const [posts, companies, projects, jobs, events, challenges, people] = await Promise.all([
      supabase.from("posts").select("id, title, body").or(like(["title", "body"])).limit(5),
      supabase.from("companies").select("id, name, slug, description, verified").or(like(["name", "description"])).limit(5),
      supabase.from("projects").select("id, title, description").or(like(["title", "description"])).limit(5),
      supabase.from("jobs").select("id, title, companies(name)").or(like(["title", "description"])).limit(5),
      supabase.from("events").select("id, title, start_date").or(like(["title", "description"])).limit(5),
      supabase.from("challenges").select("id, title, companies(name)").or(like(["title", "description"])).limit(5),
      supabase.from("profiles").select("id, full_name, username, role").or(like(["full_name", "username"])).limit(5),
    ]);

    const failed = [posts, companies, projects, jobs, events, challenges, people].filter((r) => r.error);
    if (failed.length > 0) {
      setError("Some sections could not be searched yet (their database setup may be missing). Results below may be incomplete.");
    }

    const short = (s: string | null | undefined) => (s ? (s.length > 90 ? s.slice(0, 90) + "..." : s) : undefined);
    const t = clean.toLowerCase();

    const out: Results = [
      {
        label: "Learning roadmaps",
        hits: tracks
          .filter((x) => (x.title + " " + x.intro).toLowerCase().includes(t))
          .map((x) => ({ id: x.slug, title: x.title, sub: short(x.intro), href: "/learning" })),
      },
      {
        label: "Tech feed posts",
        hits: ((posts.data ?? []) as { id: string; title: string; body: string }[]).map((x) => ({ id: x.id, title: x.title, sub: short(x.body), href: "/feed" })),
      },
      {
        label: "Companies",
        hits: ((companies.data ?? []) as { id: string; name: string; slug: string; description: string | null; verified: boolean }[]).map((x) => ({
          id: x.id, title: x.name + (x.verified ? " (verified)" : ""), sub: short(x.description), href: "/companies/" + x.slug,
        })),
      },
      {
        label: "Projects",
        hits: ((projects.data ?? []) as { id: string; title: string; description: string }[]).map((x) => ({ id: x.id, title: x.title, sub: short(x.description), href: "/projects/" + x.id })),
      },
      {
        label: "Jobs & internships",
        hits: ((jobs.data ?? []) as unknown as { id: string; title: string; companies: { name: string } | null }[]).map((x) => ({ id: x.id, title: x.title, sub: x.companies?.name, href: "/jobs" })),
      },
      {
        label: "Hackathons & events",
        hits: ((events.data ?? []) as { id: string; title: string; start_date: string }[]).map((x) => ({ id: x.id, title: x.title, sub: new Date(x.start_date).toLocaleDateString(), href: "/events" })),
      },
      {
        label: "Company challenges",
        hits: ((challenges.data ?? []) as unknown as { id: string; title: string; companies: { name: string } | null }[]).map((x) => ({ id: x.id, title: x.title, sub: x.companies?.name, href: "/challenges" })),
      },
      {
        label: "Members",
        hits: ((people.data ?? []) as { id: string; full_name: string | null; username: string | null; role: string }[]).map((x) => ({
          id: x.id, title: x.full_name || x.username || "Member", sub: (x.username ? "@" + x.username + " - " : "") + x.role, href: "/members/" + x.id,
        })),
      },
    ];

    setResults(out);
    setSearched(clean);
    setLoading(false);
  }

  const total = results ? results.reduce((sum, r) => sum + r.hits.length, 0) : 0;

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Explore</h1>
      <p className="mt-1 text-sm text-gray-400">Search technology topics, companies, projects, jobs, events, challenges and people.</p>

      <form onSubmit={handleSearch} className="mt-6 flex gap-2">
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          maxLength={100}
          placeholder="Search everything..."
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111833] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <button type="submit" disabled={loading} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && <p className="mt-4 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">{error}</p>}

      {results && (
        <div className="mt-6">
          <p className="text-sm text-gray-400">{total} result{total === 1 ? "" : "s"} for &quot;{searched}&quot;</p>
          {total === 0 && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
              Nothing found. Try a different word.
            </div>
          )}
          {results.filter((r) => r.hits.length > 0).map((r) => (
            <div key={r.label} className="mt-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">{r.label}</h2>
              <div className="mt-2 space-y-2">
                {r.hits.map((h) => {
                  const body = (
                    <>
                      <p className="font-medium text-white">{h.title}</p>
                      {h.sub && <p className="mt-0.5 text-sm text-gray-400">{h.sub}</p>}
                    </>
                  );
                  return h.href ? (
                    <Link key={h.id} href={h.href} className="block rounded-xl border border-white/10 bg-[#111833] p-3 hover:border-violet-400/50">{body}</Link>
                  ) : (
                    <div key={h.id} className="rounded-xl border border-white/10 bg-[#111833] p-3">{body}</div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}