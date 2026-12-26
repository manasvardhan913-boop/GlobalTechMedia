"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Company = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website: string | null;
  location: string | null;
  verified: boolean;
};

type Update = { id: string; title: string; body: string; created_at: string };

export default function CompanyPage() {
  const params = useParams();
  const slug = String(params.slug);
  const { profile } = useProfile();

  const [company, setCompany] = useState<Company | null>(null);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [errorText, setErrorText] = useState("");

  const [editing, setEditing] = useState(false);
  const [desc, setDesc] = useState("");
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [editError, setEditError] = useState("");
  const [editMessage, setEditMessage] = useState("");

  const [uTitle, setUTitle] = useState("");
  const [uBody, setUBody] = useState("");
  const [uError, setUError] = useState("");
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: c, error } = await supabase
      .from("companies")
      .select("id, name, slug, description, website, location, verified")
      .eq("slug", slug)
      .maybeSingle();
    if (error) {
      setErrorText(error.message);
      setStatus("error");
      return;
    }
    if (!c) {
      setStatus("missing");
      return;
    }
    const [f, m, u] = await Promise.all([
      supabase.from("company_follows").select("user_id").eq("company_id", c.id),
      supabase.from("company_members").select("user_id").eq("company_id", c.id).eq("user_id", profile.id),
      supabase
        .from("company_updates")
        .select("id, title, body, created_at")
        .eq("company_id", c.id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);
    setCompany(c as Company);
    const fl = (f.data ?? []) as { user_id: string }[];
    setFollowers(fl.length);
    setFollowing(fl.some((x) => x.user_id === profile.id));
    setIsOwner((m.data ?? []).length > 0);
    setUpdates((u.data ?? []) as Update[]);
    setStatus("ready");
  }, [slug, profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleFollow() {
    if (!company) return;
    const supabase = createClient();
    if (following) {
      await supabase.from("company_follows").delete().eq("company_id", company.id).eq("user_id", profile.id);
    } else {
      await supabase.from("company_follows").insert({ company_id: company.id, user_id: profile.id });
    }
    await load();
  }

  function startEdit() {
    if (!company) return;
    setDesc(company.description ?? "");
    setWebsite(company.website ?? "");
    setLocation(company.location ?? "");
    setEditError("");
    setEditMessage("");
    setEditing(true);
  }

  async function saveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!company) return;
    setEditError("");
    const w = website.trim();
    if (desc.length > 1000) {
      setEditError("Description must be 1000 characters or fewer.");
      return;
    }
    if (location.length > 100) {
      setEditError("Location must be 100 characters or fewer.");
      return;
    }
    if (w) {
      try {
        const u = new URL(w);
        if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error();
      } catch {
        setEditError("Website must start with http:// or https://");
        return;
      }
    }
    const supabase = createClient();
    const { data, error } = await supabase
      .from("companies")
      .update({ description: desc.trim() || null, website: w || null, location: location.trim() || null })
      .eq("id", company.id)
      .select("id");
    if (error) {
      setEditError(error.message);
      return;
    }
    if (!data || data.length === 0) {
      setEditError("You are not allowed to edit this company.");
      return;
    }
    setEditing(false);
    setEditMessage("Company details saved.");
    await load();
  }

  async function postUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!company) return;
    setUError("");
    const t = uTitle.trim();
    const b = uBody.trim();
    if (t.length < 5 || t.length > 150) {
      setUError("Title must be 5 to 150 characters.");
      return;
    }
    if (b.length < 10 || b.length > 3000) {
      setUError("Update text must be 10 to 3000 characters.");
      return;
    }
    setPosting(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("company_updates")
      .insert({ company_id: company.id, author_id: profile.id, title: t, body: b });
    setPosting(false);
    if (error) {
      setUError(error.message);
      return;
    }
    setUTitle("");
    setUBody("");
    await load();
  }

  async function removeUpdate(id: string) {
    if (!window.confirm("Delete this update?")) return;
    const supabase = createClient();
    await supabase.from("company_updates").delete().eq("id", id);
    await load();
  }

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  if (status === "loading") return <p className="text-gray-400">Loading...</p>;
  if (status === "error")
    return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load company: {errorText}</p>;
  if (status === "missing" || !company)
    return (
      <div>
        <p className="text-gray-300">This company page does not exist.</p>
        <Link href="/companies" className="mt-3 inline-block text-violet-400 hover:underline">
          Back to companies
        </Link>
      </div>
    );

  return (
    <div className="max-w-3xl">
      <Link href="/companies" className="text-sm text-gray-400 hover:text-white">
        &larr; All companies
      </Link>

      <div className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold">{company.name}</h1>
            <span
              className={
                "mt-2 inline-block rounded-full border px-3 py-0.5 text-xs " +
                (company.verified
                  ? "border-green-400/30 bg-green-400/10 text-green-300"
                  : "border-white/10 text-gray-400")
              }
            >
              {company.verified ? "Verified company" : "Not verified yet"}
            </span>
          </div>
          <button
            onClick={toggleFollow}
            className={
              "shrink-0 rounded-lg border px-5 py-2 text-sm " +
              (following ? "border-violet-400 text-violet-300" : "border-white/20 text-gray-200 hover:bg-white/5")
            }
          >
            {following ? "Following" : "Follow"}
          </button>
        </div>

        {company.location && <p className="mt-4 text-sm text-gray-400">Location: {company.location}</p>}
        {company.website && (
          <p className="mt-1 text-sm">
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="break-all text-blue-300 hover:underline"
            >
              {company.website}
            </a>
          </p>
        )}
        {company.description && <p className="mt-4 whitespace-pre-wrap text-gray-300">{company.description}</p>}
        <p className="mt-4 text-xs text-gray-500">
          {followers} follower{followers === 1 ? "" : "s"}
        </p>

        {editMessage && <p className="mt-4 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{editMessage}</p>}

        {isOwner && (<a href={"/companies/" + company.slug + "/dashboard"} className="mt-4 mr-3 inline-block rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-1.5 text-sm font-semibold text-white hover:opacity-90">Open company dashboard</a>)}

        {isOwner && !editing && (
          <button
            onClick={startEdit}
            className="mt-4 rounded-lg border border-white/20 px-4 py-1.5 text-sm text-gray-200 hover:bg-white/5"
          >
            Edit details
          </button>
        )}

        {isOwner && editing && (
          <form onSubmit={saveEdit} className="mt-4 space-y-3 border-t border-white/10 pt-4">
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} placeholder="Description" className={input} />
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Website (https://...)" className={input} />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className={input} />
            {editError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{editError}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-300 hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      <h2 className="mt-8 text-xl font-semibold">Company updates</h2>

      {isOwner && (
        <form onSubmit={postUpdate} className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <input value={uTitle} onChange={(e) => setUTitle(e.target.value)} placeholder="Update title" className={input} />
          <textarea
            value={uBody}
            onChange={(e) => setUBody(e.target.value)}
            rows={4}
            placeholder="Share a product announcement, research or technology update..."
            className={input}
          />
          {uError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{uError}</p>}
          <button
            type="submit"
            disabled={posting}
            className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {posting ? "Posting..." : "Post update"}
          </button>
        </form>
      )}

      <div className="mt-4 space-y-4">
        {updates.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            No updates yet.
          </div>
        )}
        {updates.map((u) => (
          <article key={u.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
            <p className="text-xs text-gray-400">{new Date(u.created_at).toLocaleDateString()}</p>
            <h3 className="mt-2 text-lg font-semibold text-white">{u.title}</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">{u.body}</p>
            {isOwner && (
              <button onClick={() => removeUpdate(u.id)} className="mt-3 text-sm text-red-300 hover:text-red-200">
                Delete
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}