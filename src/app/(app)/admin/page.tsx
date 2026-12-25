"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Company = { id: string; name: string; slug: string; website: string | null; verified: boolean; created_at: string };
type EventRow = { id: string; title: string; contact: string | null; verified: boolean; start_date: string };
type PostRow = { id: string; title: string; created_at: string; profiles: { full_name: string | null; username: string | null } | null };
type UserRow = { id: string; full_name: string | null; username: string | null; role: string; created_at: string };
type LogRow = { id: string; action: string; target_type: string; detail: string | null; created_at: string; profiles: { full_name: string | null } | null };

type ReportRow = { id: string; target_type: string; target_id: string; reason: string; status: string; created_at: string; profiles: { full_name: string | null; username: string | null } | null };

const tabs = ["Reports", "Companies", "Events", "Posts", "Users", "Audit log"] as const;

export default function AdminPage() {
  const { profile } = useProfile();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Companies");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [reportTitles, setReportTitles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [c, e, p, u, l] = await Promise.all([
      supabase.from("companies").select("id, name, slug, website, verified, created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("events").select("id, title, contact, verified, start_date").order("created_at", { ascending: false }).limit(100),
      supabase.from("posts").select("id, title, created_at, profiles!posts_author_id_fkey(full_name, username)").order("created_at", { ascending: false }).limit(50),
      supabase.from("profiles").select("id, full_name, username, role, created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("admin_audit_logs").select("id, action, target_type, detail, created_at, profiles!admin_audit_logs_admin_id_fkey(full_name)").order("created_at", { ascending: false }).limit(50),
    ]);
    const firstError = [c, e, p, u, l].find((r) => r.error);
    if (firstError?.error) setError("Could not load some data: " + firstError.error.message);
    setCompanies((c.data ?? []) as Company[]);
    setEvents((e.data ?? []) as EventRow[]);
    setPosts((p.data ?? []) as unknown as PostRow[]);
    setUsers((u.data ?? []) as UserRow[]);
    setLogs((l.data ?? []) as unknown as LogRow[]);

    const rep = await supabase
      .from("reports")
      .select("id, target_type, target_id, reason, status, created_at, profiles!reports_reporter_id_fkey(full_name, username)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (rep.error) setError("Could not load reports: " + rep.error.message);
    const repRows = (rep.data ?? []) as unknown as ReportRow[];
    setReports(repRows);
    const postIds = repRows.filter((r) => r.target_type === "post").map((r) => r.target_id);
    if (postIds.length > 0) {
      const pt = await supabase.from("posts").select("id, title").in("id", postIds);
      const m: Record<string, string> = {};
      ((pt.data ?? []) as { id: string; title: string }[]).forEach((x) => (m[x.id] = x.title));
      setReportTitles(m);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (profile.role === "admin") load();
  }, [load, profile.role]);

  if (profile.role !== "admin") {
    return (
      <div>
        <h1 className="text-3xl font-bold">Admin</h1>
        <p className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6 text-gray-300">
          This area is for administrators only.
        </p>
      </div>
    );
  }

  async function run(fn: string, args: Record<string, unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc(fn, args);
    if (error) return setError("Action failed: " + error.message);
    await load();
  }

  async function deleteReported(r: ReportRow) {
    if (!window.confirm("Delete the reported post permanently and close this report?")) return;
    setError("");
    const supabase = createClient();
    const del = await supabase.rpc("admin_delete_post", { p_post: r.target_id });
    if (del.error) return setError("Action failed: " + del.error.message);
    const res = await supabase.rpc("admin_resolve_report", { p_report: r.id, p_status: "reviewed" });
    if (res.error) return setError("Action failed: " + res.error.message);
    await load();
  }

  const row = "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111833] p-4";

  return (
    <div className="max-w-4xl">
      <h1 className="text-3xl font-bold">Admin dashboard</h1>
      <a href="/admin/conversations" className="mt-2 inline-block text-sm text-violet-300 hover:underline">Reported conversations</a> <a href="/admin/members" className="ml-4 mt-2 inline-block text-sm text-violet-300 hover:underline">Members and suspensions</a> <a href="/admin/invites" className="ml-4 mt-2 inline-block text-sm text-violet-300 hover:underline">Invite codes</a> <a href="/admin/colleges" className="ml-4 mt-2 inline-block text-sm text-violet-300 hover:underline">Colleges</a>
      <p className="mt-1 text-sm text-gray-400">
        {companies.length} companies - {events.length} events - {users.length} members. Every action is saved in the audit log.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={"rounded-lg px-4 py-1.5 text-sm " + (tab === t ? "bg-violet-500/20 font-medium text-violet-300" : "text-gray-400 hover:bg-white/5")}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="mt-6 text-gray-400">Loading...</p>}

      <div className="mt-6 space-y-3">
        {tab === "Reports" && (
          <>
            <p className="text-xs text-gray-400">Reports from members. Review the content, then delete it or dismiss the report.</p>
            {reports.length === 0 && !loading && <p className="text-gray-400">No reports yet.</p>}
            {reports.map((r) => (
              <div key={r.id} className={row}>
                <div className="min-w-0">
                  <p className="font-medium text-white">
                    {r.target_type === "post" ? (reportTitles[r.target_id] ?? "(post already deleted)") : r.target_type + " " + r.target_id.slice(0, 8)}
                  </p>
                  <p className="text-xs text-gray-400">
                    Reason: {r.reason} - reported by {r.profiles?.full_name || r.profiles?.username || "Member"} - {new Date(r.created_at).toLocaleDateString()} - <span className={r.status === "open" ? "text-yellow-300" : "text-gray-500"}>{r.status}</span>
                  </p>
                </div>
                {r.status === "open" && (
                  <div className="flex gap-2 text-sm">
                    {r.target_type === "post" && reportTitles[r.target_id] && (
                      <button onClick={() => deleteReported(r)} className="rounded-lg bg-red-500/20 px-3 py-1.5 text-red-300">Delete post</button>
                    )}
                    <button onClick={() => run("admin_resolve_report", { p_report: r.id, p_status: "reviewed" })} className="rounded-lg bg-green-500/20 px-3 py-1.5 text-green-300">Mark reviewed</button>
                    <button onClick={() => run("admin_resolve_report", { p_report: r.id, p_status: "dismissed" })} className="rounded-lg border border-white/20 px-3 py-1.5 text-gray-200">Dismiss</button>
                  </div>
                )}
              </div>
            ))}
          </>
        )}

        {tab === "Companies" && (
          <>
            <p className="text-xs text-gray-400">Check the company is real (official website, email from its own domain) before verifying.</p>
            {companies.length === 0 && !loading && <p className="text-gray-400">No companies yet.</p>}
            {companies.map((c) => (
              <div key={c.id} className={row}>
                <div className="min-w-0">
                  <p className="font-medium text-white">{c.name} <span className={c.verified ? "text-xs text-green-300" : "text-xs text-gray-500"}>{c.verified ? "Verified" : "Not verified"}</span></p>
                  <p className="text-xs text-gray-400">{c.website ?? "No website listed"}</p>
                </div>
                <button
                  onClick={() => run("admin_set_company_verified", { p_company: c.id, p_value: !c.verified }, c.verified ? "Remove verification from " + c.name + "?" : "Verify " + c.name + "?")}
                  className={"rounded-lg px-4 py-1.5 text-sm " + (c.verified ? "border border-white/20 text-gray-200" : "bg-green-500/20 text-green-300")}
                >
                  {c.verified ? "Unverify" : "Verify"}
                </button>
              </div>
            ))}
          </>
        )}

        {tab === "Events" && (
          <>
            {events.length === 0 && !loading && <p className="text-gray-400">No events yet.</p>}
            {events.map((ev) => (
              <div key={ev.id} className={row}>
                <div className="min-w-0">
                  <p className="font-medium text-white">{ev.title} <span className={ev.verified ? "text-xs text-green-300" : "text-xs text-gray-500"}>{ev.verified ? "Verified" : "Not verified"}</span></p>
                  <p className="text-xs text-gray-400">Contact: {ev.contact ?? "none"} - {new Date(ev.start_date).toLocaleDateString()}</p>
                </div>
                <button
                  onClick={() => run("admin_set_event_verified", { p_event: ev.id, p_value: !ev.verified }, ev.verified ? "Remove verification?" : "Verify this event?")}
                  className={"rounded-lg px-4 py-1.5 text-sm " + (ev.verified ? "border border-white/20 text-gray-200" : "bg-green-500/20 text-green-300")}
                >
                  {ev.verified ? "Unverify" : "Verify"}
                </button>
              </div>
            ))}
          </>
        )}

        {tab === "Posts" && (
          <>
            <p className="text-xs text-gray-400">Latest 50 posts. Remove posts that break the rules.</p>
            {posts.length === 0 && !loading && <p className="text-gray-400">No posts yet.</p>}
            {posts.map((p) => (
              <div key={p.id} className={row}>
                <div className="min-w-0">
                  <p className="font-medium text-white">{p.title}</p>
                  <p className="text-xs text-gray-400">by {p.profiles?.full_name || p.profiles?.username || "Member"} - {new Date(p.created_at).toLocaleDateString()}</p>
                </div>
                <button onClick={() => run("admin_delete_post", { p_post: p.id }, "Delete this post permanently?")} className="rounded-lg bg-red-500/20 px-4 py-1.5 text-sm text-red-300">
                  Delete
                </button>
              </div>
            ))}
          </>
        )}

        {tab === "Users" && (
          <>
            <p className="text-xs text-gray-400">Latest 100 members. Emails stay private and are not shown here.</p>
            {users.map((u) => (
              <div key={u.id} className={row}>
                <p className="text-white">{u.full_name || "No name"} {u.username ? <span className="text-sm text-gray-400">@{u.username}</span> : null}</p>
                <p className="text-xs text-gray-400">{u.role} - joined {new Date(u.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </>
        )}

        {tab === "Audit log" && (
          <>
            {logs.length === 0 && !loading && <p className="text-gray-400">No admin actions yet.</p>}
            {logs.map((l) => (
              <div key={l.id} className={row}>
                <p className="text-sm text-white">
                  {l.profiles?.full_name || "Admin"}: {l.action} {l.target_type}{l.detail ? ' "' + l.detail + '"' : ""}
                </p>
                <p className="text-xs text-gray-400">{new Date(l.created_at).toLocaleString()}</p>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}