"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type College = { id: string; name: string; slug: string; website: string | null; verified: boolean; created_at: string };

export default function AdminCollegesPage() {
  const { profile } = useProfile();
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.from("colleges").select("id, name, slug, website, verified, created_at").order("created_at", { ascending: false }).limit(200);
    if (error) setError("Could not load colleges: " + error.message);
    else setColleges(data as College[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (profile.role === "admin") load();
  }, [load, profile.role]);

  if (profile.role !== "admin") {
    return (
      <div>
        <h1 className="text-3xl font-bold">Colleges</h1>
        <p className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6 text-gray-300">This area is for administrators only.</p>
      </div>
    );
  }

  async function toggle(c: College) {
    if (!window.confirm((c.verified ? "Remove verification from " : "Verify ") + c.name + "?")) return;
    setError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("admin_set_college_verified", { p_college: c.id, p_value: !c.verified });
    if (error) return setError("Action failed: " + error.message);
    await load();
  }

  return (
    <div className="max-w-3xl">
      <Link href="/admin" className="text-sm text-gray-400 hover:text-white">&larr; Admin dashboard</Link>
      <h1 className="mt-3 text-3xl font-bold">Colleges</h1>
      <p className="mt-1 text-sm text-gray-400">Check that a college is real (its official website, an email from its own domain) before verifying it.</p>
      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      <div className="mt-5 space-y-3">
        {loading && <div className="skeleton h-20 rounded-2xl" />}
        {!loading && colleges.length === 0 && <p className="text-gray-400">No colleges yet.</p>}
        {colleges.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111833] p-4">
            <div className="min-w-0">
              <Link href={"/colleges/" + c.slug} className="font-medium text-white hover:underline">{c.name}</Link>{" "}
              <span className={c.verified ? "text-xs text-green-300" : "text-xs text-gray-500"}>{c.verified ? "Verified" : "Not verified"}</span>
              <p className="text-xs text-gray-400">{c.website ?? "No website listed"}</p>
            </div>
            <button onClick={() => toggle(c)} className={"rounded-lg px-4 py-1.5 text-sm " + (c.verified ? "border border-white/20 text-gray-200" : "bg-green-500/20 text-green-700")}>
              {c.verified ? "Unverify" : "Verify"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}