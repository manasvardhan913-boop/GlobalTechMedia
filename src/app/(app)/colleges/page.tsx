"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type College = { id: string; name: string; slug: string; description: string | null; location: string | null; verified: boolean };

function validUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function CollegesPage() {
  const { profile } = useProfile();
  const router = useRouter();
  const [colleges, setColleges] = useState<College[]>([]);
  const [mine, setMine] = useState<{ slug: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [c, m] = await Promise.all([
      supabase.from("colleges").select("id, name, slug, description, location, verified").order("verified", { ascending: false }).order("created_at", { ascending: false }).limit(200),
      supabase.from("college_members").select("colleges(slug, name)").eq("user_id", profile.id).maybeSingle(),
    ]);
    if (c.error) setLoadError("Could not load colleges. Did you run the colleges SQL in Supabase? " + c.error.message);
    else setColleges(c.data as College[]);
    const col = (m.data as unknown as { colleges: { slug: string; name: string } | null } | null)?.colleges;
    setMine(col ?? null);
    setLoading(false);
  }, [profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    const n = name.trim();
    const w = website.trim();
    if (n.length < 2 || n.length > 100) return setFormError("The college name must be 2 to 100 characters.");
    if (description.length > 1000) return setFormError("The description must be 1000 characters or fewer.");
    if (location.length > 100) return setFormError("The location must be 100 characters or fewer.");
    if (w && !validUrl(w)) return setFormError("The website must start with http:// or https://");
    setCreating(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("create_college", { p_name: n, p_description: description, p_website: w, p_location: location });
    setCreating(false);
    if (error) return setFormError(error.message);
    router.push("/colleges/" + data);
  }

  const term = search.trim().toLowerCase();
  const shown = colleges.filter((c) => !term || (c.name + " " + (c.location ?? "")).toLowerCase().includes(term));
  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Colleges</h1>
      <p className="mt-1 text-sm text-gray-400">Find your college, join its student community, and see what it organizes.</p>

      {mine && (
        <div className="mt-6 rounded-2xl border border-blue-400/30 bg-blue-400/10 p-5">
          <p className="text-sm text-gray-300">You manage:</p>
          <Link href={"/colleges/" + mine.slug} className="font-semibold text-blue-300 hover:underline">{mine.name}</Link>
        </div>
      )}

      {!mine && profile.role === "college" && !loading && (
        <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <h2 className="font-semibold text-blue-300">Create your college page</h2>
          <p className="text-xs text-gray-400">New college pages start as not verified. Our team checks basic details before a college gets a verified badge.</p>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="College name" className={input} />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={1000} placeholder="About the college and its technology programs" className={input} />
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Website (https://...)" className={input} />
            <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} placeholder="Location" className={input} />
          </div>
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button type="submit" disabled={creating} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {creating ? "Creating..." : "Create college page"}
          </button>
        </form>
      )}

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        maxLength={80}
        placeholder="Search colleges by name or place..."
        className="mt-6 w-full rounded-lg border border-white/10 bg-[#111833] px-3 py-2 text-white outline-none focus:border-violet-400"
      />

      {loadError && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{loadError}</p>}

      <div className="mt-5 space-y-3">
        {loading && [0, 1, 2].map((i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}
        {!loading && !loadError && shown.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-sm text-gray-400">
            {term ? "No colleges match your search." : "No colleges yet. College accounts can create the first page."}
          </div>
        )}
        {shown.map((c) => (
          <Link key={c.id} href={"/colleges/" + c.slug} className="block rounded-2xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-white">{c.name}</p>
              <span className={"rounded-full border px-2 py-0.5 text-xs " + (c.verified ? "border-green-400/30 bg-green-400/10 text-green-300" : "border-white/10 text-gray-400")}>
                {c.verified ? "Verified" : "Not verified"}
              </span>
            </div>
            {c.location && <p className="mt-0.5 text-xs text-gray-400">{c.location}</p>}
            {c.description && <p className="mt-2 line-clamp-2 text-sm text-gray-300">{c.description}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}