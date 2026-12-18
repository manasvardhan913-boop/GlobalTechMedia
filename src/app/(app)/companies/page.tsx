"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type CompanyRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  location: string | null;
  verified: boolean;
  company_follows: { user_id: string }[];
};

export default function CompaniesPage() {
  const { profile } = useProfile();
  const router = useRouter();
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [myCompany, setMyCompany] = useState<{ slug: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(
    async (term: string) => {
      const supabase = createClient();
      setLoadError("");
      let query = supabase
        .from("companies")
        .select("id, name, slug, description, location, verified, company_follows(user_id)")
        .order("verified", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50);
      const clean = term.trim().replace(/[%_,()]/g, " ");
      if (clean) query = query.ilike("name", "%" + clean + "%");

      const [list, mine] = await Promise.all([
        query,
        supabase.from("company_members").select("companies(slug, name)").eq("user_id", profile.id).maybeSingle(),
      ]);

      if (list.error) {
        setLoadError("Could not load companies. Did you run the company SQL in Supabase? " + list.error.message);
      } else {
        setCompanies(list.data as unknown as CompanyRow[]);
      }
      const c = (mine.data as unknown as { companies: { slug: string; name: string } | null } | null)?.companies;
      setMyCompany(c ?? null);
      setLoading(false);
    },
    [profile.id]
  );

  useEffect(() => {
    load("");
  }, [load]);

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setActiveSearch(search.trim());
    setLoading(true);
    load(search);
  }

  function clearSearch() {
    setSearch("");
    setActiveSearch("");
    setLoading(true);
    load("");
  }

  async function toggleFollow(c: CompanyRow) {
    const supabase = createClient();
    const following = c.company_follows.some((f) => f.user_id === profile.id);
    if (following) {
      await supabase.from("company_follows").delete().eq("company_id", c.id).eq("user_id", profile.id);
    } else {
      await supabase.from("company_follows").insert({ company_id: c.id, user_id: profile.id });
    }
    await load(activeSearch);
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    const n = name.trim();
    const w = website.trim();
    if (n.length < 2 || n.length > 80) {
      setFormError("Company name must be 2 to 80 characters.");
      return;
    }
    if (description.length > 1000) {
      setFormError("Description must be 1000 characters or fewer.");
      return;
    }
    if (location.length > 100) {
      setFormError("Location must be 100 characters or fewer.");
      return;
    }
    if (w) {
      try {
        const u = new URL(w);
        if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error();
      } catch {
        setFormError("Website must start with http:// or https://");
        return;
      }
    }
    setCreating(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("create_company", {
      p_name: n,
      p_description: description,
      p_website: w,
      p_location: location,
    });
    setCreating(false);
    if (error) {
      setFormError(error.message);
      return;
    }
    router.push("/companies/" + data);
  }

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Companies</h1>
      <p className="mt-1 text-sm text-gray-400">Discover technology companies and follow their updates.</p>

      {myCompany && (
        <div className="mt-6 rounded-2xl border border-blue-400/30 bg-blue-400/10 p-5">
          <p className="text-sm text-gray-300">You manage:</p>
          <Link href={"/companies/" + myCompany.slug} className="font-semibold text-blue-300 hover:underline">
            {myCompany.name}
          </Link>
        </div>
      )}

      {!myCompany && profile.role === "company" && !loading && (
        <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <h2 className="font-semibold text-blue-300">Create your company page</h2>
          <p className="text-xs text-gray-400">
            New company pages start unverified. Verification is a manual check before a company can be trusted with
            high-trust opportunities.
          </p>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Company name" className={input} />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What does your company build?"
            className={input}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="Website (https://...)"
              className={input}
            />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className={input} />
          </div>
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create company page"}
          </button>
        </form>
      )}

      <form onSubmit={handleSearch} className="mt-6 flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={100}
          placeholder="Search companies by name..."
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111833] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <button
          type="submit"
          className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Search
        </button>
        {activeSearch && (
          <button
            type="button"
            onClick={clearSearch}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
          >
            Clear
          </button>
        )}
      </form>

      {loadError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{loadError}</p>}

      <div className="mt-6 space-y-4">
        {loading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-32 rounded-2xl" />
            ))}
          </div>
        )}
        {!loading && !loadError && companies.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            {activeSearch ? "No companies match your search." : "No companies yet. Company accounts can create the first page."}
          </div>
        )}
        {companies.map((c) => {
          const following = c.company_follows.some((f) => f.user_id === profile.id);
          return (
            <div key={c.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={"/companies/" + c.slug} className="text-lg font-semibold text-white hover:underline">
                    {c.name}
                  </Link>
                  <span
                    className={
                      "ml-2 rounded-full border px-2 py-0.5 align-middle text-xs " +
                      (c.verified
                        ? "border-green-400/30 bg-green-400/10 text-green-300"
                        : "border-white/10 text-gray-500")
                    }
                  >
                    {c.verified ? "Verified" : "Not verified"}
                  </span>
                  {c.location && <p className="mt-1 text-xs text-gray-400">{c.location}</p>}
                </div>
                <button
                  onClick={() => toggleFollow(c)}
                  className={
                    "shrink-0 rounded-lg border px-4 py-1.5 text-sm " +
                    (following
                      ? "border-violet-400 text-violet-300"
                      : "border-white/20 text-gray-300 hover:bg-white/5")
                  }
                >
                  {following ? "Following" : "Follow"}
                </button>
              </div>
              {c.description && <p className="mt-3 line-clamp-3 text-sm text-gray-300">{c.description}</p>}
              <p className="mt-3 text-xs text-gray-500">
                {c.company_follows.length} follower{c.company_follows.length === 1 ? "" : "s"}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}