"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type JobRow = { title: string; deadline: string | null; applications: number };
type ChallengeRow = { title: string; deadline: string; registrations: number; submissions: number };
type Stats = {
  followers: number;
  updates: number;
  jobs_total: number;
  jobs_open: number;
  applications_total: number;
  applications_30d: number;
  application_status: Record<string, number>;
  challenges_total: number;
  challenges_open: number;
  registrations_total: number;
  submissions_total: number;
  submission_status: Record<string, number>;
  jobs: JobRow[];
  challenges: ChallengeRow[];
};

const jobStatuses = ["submitted", "under_review", "shortlisted", "accepted", "rejected"];
const challengeStatuses = ["submitted", "under_review", "shortlisted", "accepted", "rejected", "feedback_available"];

function Bars({ title, data, order }: { title: string; data: Record<string, number>; order: string[] }) {
  const total = order.reduce((s, k) => s + (data[k] ?? 0), 0);
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111833] p-5">
      <h3 className="font-semibold text-white">{title}</h3>
      {total === 0 && <p className="mt-2 text-sm text-gray-400">Nothing yet.</p>}
      <div className="mt-3 space-y-2">
        {total > 0 &&
          order.map((k) => {
            const v = data[k] ?? 0;
            const pct = Math.round((v / total) * 100);
            return (
              <div key={k}>
                <div className="flex justify-between text-xs text-gray-400">
                  <span>{k.replace(/_/g, " ")}</span>
                  <span>{v}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full" style={{ width: pct + "%", background: "#1877f2" }} />
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export default function CompanyDashboardPage() {
  const params = useParams();
  const slug = String(params.slug);
  const [name, setName] = useState("");
  const [verified, setVerified] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "denied" | "error">("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) {
      setStatus("missing");
      return;
    }
    const supabase = createClient();
    const c = await supabase.from("companies").select("id, name, verified").eq("slug", slug).maybeSingle();
    if (c.error) {
      setError(c.error.message);
      setStatus("error");
      return;
    }
    if (!c.data) {
      setStatus("missing");
      return;
    }
    setName(c.data.name);
    setVerified(Boolean(c.data.verified));
    const s = await supabase.rpc("company_stats", { p_company: c.data.id });
    if (s.error) {
      if (/not allowed/i.test(s.error.message)) setStatus("denied");
      else {
        setError(s.error.message + " Did you run the company dashboard SQL in Supabase?");
        setStatus("error");
      }
      return;
    }
    setStats(s.data as Stats);
    setStatus("ready");
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  if (status === "loading") return <div className="skeleton h-48 rounded-2xl" />;
  if (status === "error") return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load the dashboard: {error}</p>;
  if (status === "missing") {
    return (
      <div>
        <p className="text-gray-300">This company page does not exist.</p>
        <Link href="/companies" className="mt-3 inline-block text-violet-400 hover:underline">Back to companies</Link>
      </div>
    );
  }
  if (status === "denied" || !stats) {
    return (
      <div>
        <p className="rounded-2xl border border-white/10 bg-[#111833] p-6 text-gray-300">The dashboard is only for the company&apos;s own team.</p>
        <Link href={"/companies/" + slug} className="mt-3 inline-block text-violet-400 hover:underline">Back to the company page</Link>
      </div>
    );
  }

  const card = (label: string, value: number, sub?: string) => (
    <div className="rounded-xl border border-white/10 bg-[#0b1020] p-3 text-center">
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-gray-400">{label}</p>
      {sub && <p className="text-[11px] text-gray-500">{sub}</p>}
    </div>
  );

  return (
    <div className="max-w-3xl">
      <Link href={"/companies/" + slug} className="text-sm text-gray-400 hover:text-white">&larr; Back to {name}</Link>
      <h1 className="mt-3 text-3xl font-bold">Company dashboard</h1>
      <p className="mt-1 text-sm text-gray-400">
        {name} {verified ? "(verified)" : "(not verified yet, so jobs and challenges cannot be posted)"}. Totals only. Applicant details stay on the Jobs and Challenges pages.
      </p>

      <h2 className="mt-6 text-xl font-semibold">Overview</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {card("Followers", stats.followers)}
        {card("Updates posted", stats.updates)}
        {card("Jobs", stats.jobs_total, stats.jobs_open + " open")}
        {card("Challenges", stats.challenges_total, stats.challenges_open + " open")}
      </div>

      <h2 className="mt-8 text-xl font-semibold">Jobs and applications</h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {card("Applications in total", stats.applications_total)}
        {card("Applications in the last 30 days", stats.applications_30d)}
      </div>
      <div className="mt-3">
        <Bars title="Applications by status" data={stats.application_status} order={jobStatuses} />
      </div>
      <div className="mt-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
        <h3 className="font-semibold text-white">Your jobs</h3>
        {stats.jobs.length === 0 && <p className="mt-2 text-sm text-gray-400">No jobs posted yet. Verified companies can post them on the Jobs page.</p>}
        <div className="mt-2 divide-y divide-white/10">
          {stats.jobs.map((j, i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate text-white">{j.title}</span>
              <span className="shrink-0 text-xs text-gray-400">{j.deadline ? "deadline " + new Date(j.deadline).toLocaleDateString() : "no deadline"}</span>
              <span className="shrink-0 font-medium text-[#1877f2]">{j.applications} applied</span>
            </div>
          ))}
        </div>
        <Link href="/jobs" className="mt-2 inline-block text-sm text-[#1877f2] hover:underline">Manage applicants on the Jobs page</Link>
      </div>

      <h2 className="mt-8 text-xl font-semibold">Challenges</h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {card("Registrations", stats.registrations_total)}
        {card("Submissions", stats.submissions_total)}
      </div>
      <div className="mt-3">
        <Bars title="Submissions by status" data={stats.submission_status} order={challengeStatuses} />
      </div>
      <div className="mt-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
        <h3 className="font-semibold text-white">Your challenges</h3>
        {stats.challenges.length === 0 && <p className="mt-2 text-sm text-gray-400">No challenges posted yet. Verified companies can post them on the Challenges page.</p>}
        <div className="mt-2 divide-y divide-white/10">
          {stats.challenges.map((c, i) => (
            <div key={i} className="py-2 text-sm">
              <p className="truncate text-white">{c.title}</p>
              <p className="text-xs text-gray-400">
                deadline {new Date(c.deadline).toLocaleDateString()} - {c.registrations} registered - {c.submissions} submitted
              </p>
            </div>
          ))}
        </div>
        <Link href="/challenges" className="mt-2 inline-block text-sm text-[#1877f2] hover:underline">Review submissions on the Challenges page</Link>
      </div>
    </div>
  );
}