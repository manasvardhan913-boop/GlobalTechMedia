"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Person = { full_name: string | null; username: string | null } | null;
type ReportRow = { id: string; target_id: string; reason: string; created_at: string; profiles: Person };
type Message = { id: string; sender_id: string; body: string; created_at: string };
type Convo = { user_a: string; user_b: string; a: Person; b: Person };

const nameOf = (p: Person) => p?.full_name || p?.username || "Member";

export default function ReportedConversationsPage() {
  const { profile } = useProfile();
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openReport, setOpenReport] = useState<string | null>(null);
  const [convo, setConvo] = useState<Convo | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("reports")
      .select("id, target_id, reason, created_at, profiles!reports_reporter_id_fkey(full_name, username)")
      .eq("target_type", "conversation")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) setError("Could not load reports: " + error.message);
    else setReports(data as unknown as ReportRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (profile.role === "admin") load();
  }, [load, profile.role]);

  if (profile.role !== "admin") {
    return (
      <div>
        <h1 className="text-3xl font-bold">Reported conversations</h1>
        <p className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6 text-gray-300">This area is for administrators only.</p>
      </div>
    );
  }

  async function view(r: ReportRow) {
    setError("");
    const supabase = createClient();
    const log = await supabase.rpc("admin_log_conversation_view", { p_conversation: r.target_id });
    if (log.error) return setError("Could not open: " + log.error.message);
    const c = await supabase
      .from("conversations")
      .select("user_a, user_b, a:profiles!conversations_user_a_fkey(full_name, username), b:profiles!conversations_user_b_fkey(full_name, username)")
      .eq("id", r.target_id)
      .maybeSingle();
    const m = await supabase
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", r.target_id)
      .order("created_at", { ascending: true })
      .limit(300);
    if (c.error || m.error) return setError("Could not load the conversation: " + (c.error?.message ?? m.error?.message));
    setConvo(c.data as unknown as Convo | null);
    setMessages((m.data ?? []) as Message[]);
    setOpenReport(r.id);
  }

  async function resolve(r: ReportRow, status: "reviewed" | "dismissed") {
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("admin_resolve_report", { p_report: r.id, p_status: status });
    if (error) return setError("Action failed: " + error.message);
    setOpenReport(null);
    setConvo(null);
    setMessages([]);
    await load();
  }

  const senderName = (id: string) => (convo ? (id === convo.user_a ? nameOf(convo.a) : nameOf(convo.b)) : "Member");

  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="text-sm text-gray-400 hover:text-white">&larr; Admin dashboard</Link>
      <h1 className="mt-3 text-3xl font-bold">Reported conversations</h1>
      <p className="mt-1 text-sm text-gray-400">
        You can read a conversation only while a report on it is open. Each time you open one, it is written to the audit log. Handle this content with care.
      </p>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="mt-6 text-gray-400">Loading...</p>}
      {!loading && reports.length === 0 && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">No open reports about conversations.</div>
      )}

      <div className="mt-6 space-y-4">
        {reports.map((r) => (
          <div key={r.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
            <p className="text-sm text-white">
              Reported by {nameOf(r.profiles)} - reason: <span className="text-yellow-300">{r.reason}</span>
            </p>
            <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleString()}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {openReport !== r.id && (
                <button onClick={() => view(r)} className="rounded-lg bg-violet-500/30 px-4 py-1.5 text-violet-200">Read conversation</button>
              )}
              <button onClick={() => resolve(r, "reviewed")} className="rounded-lg bg-green-500/20 px-4 py-1.5 text-green-300">Mark reviewed</button>
              <button onClick={() => resolve(r, "dismissed")} className="rounded-lg border border-white/20 px-4 py-1.5 text-gray-200">Dismiss</button>
            </div>

            {openReport === r.id && (
              <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto rounded-xl bg-[#0b1020] p-4">
                {convo && (
                  <p className="text-xs text-gray-400">Between {nameOf(convo.a)} and {nameOf(convo.b)}</p>
                )}
                {messages.length === 0 && <p className="text-sm text-gray-400">No messages.</p>}
                {messages.map((m) => (
                  <div key={m.id}>
                    <p className="text-xs text-gray-500">{senderName(m.sender_id)} - {new Date(m.created_at).toLocaleString()}</p>
                    <p className="whitespace-pre-wrap text-sm text-gray-200">{m.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}