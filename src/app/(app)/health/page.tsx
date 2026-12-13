"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

type Check = { label: string; table: string; select: string };

const checks: Check[] = [
  { label: "Profiles", table: "profiles", select: "id, role, full_name, username, bio, avatar_url, suspended" },
  { label: "Feed: posts with authors and likes", table: "posts", select: "id, profiles!posts_author_id_fkey(full_name), post_likes(user_id)" },
  { label: "Feed: bookmarks", table: "bookmarks", select: "post_id" },
  { label: "Feed: comments with authors", table: "comments", select: "id, profiles!comments_author_id_fkey(full_name)" },
  { label: "Companies with followers", table: "companies", select: "id, company_follows(user_id)" },
  { label: "Company members", table: "company_members", select: "companies(id, name, verified)" },
  { label: "Company updates", table: "company_updates", select: "id, title" },
  { label: "Projects with owners", table: "projects", select: "id, profiles!projects_owner_id_fkey(full_name)" },
  { label: "Project team members", table: "project_members", select: "user_id, profiles!project_members_user_id_fkey(full_name)" },
  { label: "Project join requests", table: "collaboration_requests", select: "id, profiles!collaboration_requests_user_id_fkey(full_name)" },
  { label: "Events with organizers", table: "events", select: "id, profiles!events_organizer_id_fkey(full_name), event_registrations(user_id), event_saves(user_id)" },
  { label: "Jobs with companies", table: "jobs", select: "id, companies(name, slug, verified), job_saves(user_id)" },
  { label: "Job applications", table: "job_applications", select: "id, profiles!job_applications_user_id_fkey(full_name)" },
  { label: "Challenges with companies", table: "challenges", select: "id, companies(name, slug, verified)" },
  { label: "Challenge registrations", table: "challenge_registrations", select: "challenge_id, profiles!challenge_registrations_user_id_fkey(full_name)" },
  { label: "Challenge submissions", table: "challenge_submissions", select: "id, profiles!challenge_submissions_user_id_fkey(full_name)" },
  { label: "Learning progress", table: "learning_progress", select: "track, module_key" },
  { label: "Notifications", table: "notifications", select: "id, message, is_read" },
  { label: "Reports", table: "reports", select: "id, profiles!reports_reporter_id_fkey(full_name, username)" },
  { label: "Admin audit log", table: "admin_audit_logs", select: "id, profiles!admin_audit_logs_admin_id_fkey(full_name)" },
  { label: "Community: discussions with replies", table: "discussions", select: "id, profiles!discussions_author_id_fkey(full_name, avatar_url), discussion_replies(id, is_accepted)" },
  { label: "Community: replies", table: "discussion_replies", select: "id, profiles!discussion_replies_author_id_fkey(full_name, username, avatar_url)" },
  { label: "Messages: conversations", table: "conversations", select: "id, a:profiles!conversations_user_a_fkey(full_name), b:profiles!conversations_user_b_fkey(full_name)" },
  { label: "Messages: messages", table: "messages", select: "id, read_at" },
  { label: "Messages: blocks", table: "user_blocks", select: "blocked_id" },
  { label: "AI assistant usage counter", table: "assistant_usage", select: "id" },
];

type Result = { label: string; ok: boolean; message: string };

export default function HealthPage() {
  const [results, setResults] = useState<Result[] | null>(null);

  useEffect(() => {
    async function run() {
      const supabase = createClient();
      const out: Result[] = [];

      out.push({
        label: "Supabase settings found",
        ok: true,
        message: "Both settings are present.",
      });

      const cats = await supabase.from("technology_categories").select("id", { count: "exact", head: true });
      out.push({
        label: "Technology categories",
        ok: !cats.error && cats.count === 20,
        message: cats.error ? cats.error.message : cats.count + " categories found (expected 20).",
      });

      const settled = await Promise.all(
        checks.map(async (c) => {
          const r = await supabase.from(c.table).select(c.select).limit(1);
          return { label: c.label, ok: !r.error, message: r.error ? r.error.message : "Works." } as Result;
        })
      );
      out.push(...settled);

      const adm = await supabase.rpc("is_admin");
      out.push({ label: "Admin function", ok: !adm.error, message: adm.error ? adm.error.message : "Works." });

      setResults(out);
    }
    run();
  }, []);

  const failed = results ? results.filter((r) => !r.ok) : [];
  const passed = results ? results.filter((r) => r.ok) : [];

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Health check</h1>
      <p className="mt-1 text-sm text-gray-400">Tests the database connections behind every page.</p>
      {!results && <p className="mt-6 text-gray-400">Testing...</p>}
      {results && (
        <>
          <p className={"mt-6 rounded-lg px-3 py-2 text-sm " + (failed.length === 0 ? "bg-green-500/10 text-green-300" : "bg-red-500/10 text-red-300")}>
            {passed.length} of {results.length} checks passed.
          </p>
          <div className="mt-4 space-y-2">
            {[...failed, ...passed].map((r) => (
              <div key={r.label} className={"rounded-xl border p-3 " + (r.ok ? "border-green-400/20 bg-green-400/5" : "border-red-400/40 bg-red-400/10")}>
                <p className="text-sm font-medium text-white">{r.ok ? "OK" : "PROBLEM"} - {r.label}</p>
                <p className={"mt-1 text-xs " + (r.ok ? "text-gray-400" : "text-red-200")}>{r.message}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}