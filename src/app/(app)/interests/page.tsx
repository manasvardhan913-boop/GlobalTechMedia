"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Category = { id: number; name: string };

export default function InterestsPage() {
  const { profile } = useProfile();
  const [cats, setCats] = useState<Category[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const [c, i] = await Promise.all([
        supabase.from("technology_categories").select("id, name").order("id"),
        supabase.from("user_interests").select("category_id").eq("user_id", profile.id),
      ]);
      if (c.error) setError("Could not load the topics: " + c.error.message);
      else setCats(c.data as Category[]);
      if (i.error) setError("Could not load your interests. Did you run the interests SQL in Supabase? " + i.error.message);
      else setSelected(new Set((i.data ?? []).map((r: { category_id: number }) => r.category_id)));
      setLoading(false);
    }
    load();
  }, [profile.id]);

  function toggle(id: number) {
    setMessage("");
    setError("");
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else if (next.size >= 10) {
      setError("You can choose at most 10 interests.");
      return;
    } else next.add(id);
    setSelected(next);
  }

  async function save() {
    setError("");
    setMessage("");
    setSaving(true);
    const supabase = createClient();
    const del = await supabase.from("user_interests").delete().eq("user_id", profile.id);
    if (del.error) {
      setSaving(false);
      return setError("Could not save: " + del.error.message);
    }
    if (selected.size > 0) {
      const rows = Array.from(selected).map((id) => ({ user_id: profile.id, category_id: id }));
      const ins = await supabase.from("user_interests").insert(rows);
      if (ins.error) {
        setSaving(false);
        return setError("Could not save: " + ins.error.message);
      }
    }
    setSaving(false);
    setMessage("Saved. Your Home page now shows posts from these topics first.");
  }

  return (
    <div className="max-w-2xl">
      <Link href="/dashboard" className="text-sm text-gray-400 hover:text-white">&larr; Back to Home</Link>
      <h1 className="mt-3 text-3xl font-bold">Your interests</h1>
      <p className="mt-1 text-sm text-gray-400">
        Choose up to 10 technology topics. Your Home page shows recent posts from these topics first. You can change this any time.
      </p>

      {loading && <p className="mt-6 text-gray-400">Loading...</p>}

      <div className="mt-6 flex flex-wrap gap-2">
        {cats.map((c) => {
          const on = selected.has(c.id);
          return (
            <button
              key={c.id}
              onClick={() => toggle(c.id)}
              className={"rounded-full px-4 py-2 text-sm " + (on ? "bg-[#1877f2] text-[#ffffff]" : "bg-[#e4e6eb] text-[#050505] hover:bg-[#d8dadf]")}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {message && <p className="mt-4 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{message}</p>}

      <div className="mt-6 flex items-center gap-4">
        <button onClick={save} disabled={saving} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-2.5 font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {saving ? "Saving..." : "Save interests"}
        </button>
        <span className="text-sm text-gray-400">{selected.size} of 10 chosen</span>
      </div>
    </div>
  );
}