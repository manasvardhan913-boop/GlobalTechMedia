"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type UserRow = {
  id: string;
  full_name: string | null;
  username: string | null;
  role: string;
  suspended: boolean;
  suspended_reason: string | null;
  created_at: string;
};

export default function AdminMembersPage() {
  const { profile } = useProfile();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [onlySuspended, setOnlySuspended] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, username, role, suspended, suspended_reason, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) setError("Could not load members. Did you run the suspension SQL in Supabase? " + error.message);
    else setUsers(data as UserRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (profile.role === "admin") load();
  }, [load, profile.role]);

  if (profile.role !== "admin") {
    return (
      <div>
        <h1 className="text-3xl font-bold">Members</h1>
        <p className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6 text-gray-300">This area is for administrators only.</p>
      </div>
    );
  }

  async function suspend(u: UserRow) {
    const reason = window.prompt("Why are you suspending " + (u.full_name || u.username || "this member") + "? (at least 3 characters)");
    if (reason === null) return;
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("admin_set_suspended", { p_user: u.id, p_value: true, p_reason: reason });
    if (error) return setError("Action failed: " + error.message);
    await load();
  }

  async function lift(u: UserRow) {
    if (!window.confirm("Lift the suspension for " + (u.full_name || u.username || "this member") + "?")) return;
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("admin_set_suspended", { p_user: u.id, p_value: false, p_reason: "" });
    if (error) return setError("Action failed: " + error.message);
    await load();
  }

  const term = search.trim().toLowerCase();
  const shown = users.filter((u) => {
    if (onlySuspended && !u.suspended) return false;
    if (!term) return true;
    return (u.full_name ?? "").toLowerCase().includes(term) || (u.username ?? "").toLowerCase().includes(term);
  });

  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="text-sm text-gray-400 hover:text-white">&larr; Admin dashboard</Link>
      <h1 className="mt-3 text-3xl font-bold">Members</h1>
      <p className="mt-1 text-sm text-gray-400">
        A suspended member can log in and read, but cannot post, comment, reply, message, apply or publish. Every suspension is saved in the audit log.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={60}
          placeholder="Search by name or username..."
          className="w-full rounded-lg border border-white/10 bg-[#111833] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={onlySuspended} onChange={(e) => setOnlySuspended(e.target.checked)} /> Suspended only
        </label>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="mt-6 text-gray-400">Loading...</p>}

      <div className="mt-6 space-y-3">
        {!loading && shown.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">No members found.</div>
        )}
        {shown.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111833] p-4">
            <div className="min-w-0">
              <p className="text-white">
                {u.full_name || "No name"} {u.username && <span className="text-sm text-gray-400">@{u.username}</span>}
                {u.suspended && <span className="ml-2 rounded-full bg-red-500/20 px-2 py-0.5 text-xs text-red-300">Suspended</span>}
              </p>
              <p className="text-xs text-gray-400">{u.role} - joined {new Date(u.created_at).toLocaleDateString()}</p>
              {u.suspended && u.suspended_reason && <p className="mt-1 text-xs text-red-200">Reason: {u.suspended_reason}</p>}
            </div>
            {u.role !== "admin" && u.id !== profile.id && (
              u.suspended ? (
                <button onClick={() => lift(u)} className="rounded-lg border border-white/20 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/5">Lift suspension</button>
              ) : (
                <button onClick={() => suspend(u)} className="rounded-lg bg-red-500/20 px-4 py-1.5 text-sm text-red-300 hover:bg-red-500/30">Suspend</button>
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}