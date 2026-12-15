"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Invite = {
  code: string;
  max_uses: number;
  used_count: number;
  active: boolean;
  note: string | null;
  created_at: string;
};

export default function InvitesPage() {
  const { profile } = useProfile();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [required, setRequired] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [maxUses, setMaxUses] = useState("20");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [list, setting] = await Promise.all([
      supabase.from("invite_codes").select("code, max_uses, used_count, active, note, created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("app_settings").select("value").eq("key", "invite_required").maybeSingle(),
    ]);
    if (list.error) setError("Could not load codes. Did you run the invite-code SQL in Supabase? " + list.error.message);
    else setInvites(list.data as Invite[]);
    setRequired(setting.data ? setting.data.value === "true" : true);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (profile.role === "admin") load();
  }, [load, profile.role]);

  if (profile.role !== "admin") {
    return (
      <div>
        <h1 className="text-3xl font-bold">Invite codes</h1>
        <p className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6 text-gray-300">This area is for administrators only.</p>
      </div>
    );
  }

  async function createInvite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const n = Number(maxUses);
    if (!Number.isInteger(n) || n < 1 || n > 1000) return setError("Uses must be a whole number from 1 to 1000.");
    if (note.length > 100) return setError("The note must be 100 characters or fewer.");
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("admin_create_invite", { p_max_uses: n, p_note: note });
    setBusy(false);
    if (error) return setError("Could not create the code: " + error.message);
    setNote("");
    await load();
  }

  async function setActive(code: string, value: boolean) {
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("admin_set_invite_active", { p_code: code, p_active: value });
    if (error) return setError("Action failed: " + error.message);
    await load();
  }

  async function setGate(value: boolean) {
    if (!value && !window.confirm("Turn the invite requirement OFF? Anyone with the signup link will be able to create an account.")) return;
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("admin_set_invite_required", { p_value: value });
    if (error) return setError("Action failed: " + error.message);
    await load();
  }

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setError("Could not copy automatically. Select the text and copy it by hand.");
    }
  }

  const invitation = (code: string) =>
    "Join GlobalTechMedia, a technology-only community for students and developers. Sign up here: " +
    window.location.origin + "/signup and use the invite code " + code + ". It is an early version, so please tell me what is confusing or missing.";

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="text-sm text-gray-400 hover:text-white">&larr; Admin dashboard</Link>
      <h1 className="mt-3 text-3xl font-bold">Invite codes</h1>
      <p className="mt-1 text-sm text-gray-400">Control who can create an account while the site is in early testing.</p>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      {required !== null && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111833] p-4">
          <p className="text-sm text-white">
            Invite code required to sign up:{" "}
            <span className={required ? "font-semibold text-green-300" : "font-semibold text-red-300"}>{required ? "ON" : "OFF (anyone can sign up)"}</span>
          </p>
          <button onClick={() => setGate(!required)} className="rounded-lg border border-white/20 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/5">
            {required ? "Turn off" : "Turn on"}
          </button>
        </div>
      )}

      <form onSubmit={createInvite} className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-4">
        <h2 className="font-semibold text-blue-300">Create a new code</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder="Note, for example: Python club" className={input + " sm:col-span-2"} />
          <input value={maxUses} onChange={(e) => setMaxUses(e.target.value)} inputMode="numeric" placeholder="Uses" className={input} />
        </div>
        <button type="submit" disabled={busy} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {busy ? "Creating..." : "Create code"}
        </button>
      </form>

      {loading && <p className="mt-6 text-gray-400">Loading...</p>}

      <div className="mt-6 space-y-3">
        {!loading && invites.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">No codes yet. Create the first one above.</div>
        )}
        {invites.map((c) => (
          <div key={c.code} className="rounded-2xl border border-white/10 bg-[#111833] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-lg font-semibold text-white">{c.code}</p>
              <span className={"rounded-full px-2 py-0.5 text-xs " + (c.active && c.used_count < c.max_uses ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300")}>
                {!c.active ? "Switched off" : c.used_count >= c.max_uses ? "Used up" : "Active"}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-400">
              Used {c.used_count} of {c.max_uses}{c.note ? " - " + c.note : ""} - created {new Date(c.created_at).toLocaleDateString()}
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              <button onClick={() => copyText(c.code, "code-" + c.code)} className="rounded-lg border border-white/20 px-3 py-1.5 text-gray-200 hover:bg-white/5">
                {copied === "code-" + c.code ? "Copied" : "Copy code"}
              </button>
              <button onClick={() => copyText(invitation(c.code), "msg-" + c.code)} className="rounded-lg border border-white/20 px-3 py-1.5 text-gray-200 hover:bg-white/5">
                {copied === "msg-" + c.code ? "Copied" : "Copy invitation message"}
              </button>
              <button onClick={() => setActive(c.code, !c.active)} className="rounded-lg px-3 py-1.5 text-violet-300 hover:bg-white/5">
                {c.active ? "Switch off" : "Switch on"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}