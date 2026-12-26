"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { projectTypes, projectStatuses, labelFor } from "@/lib/projects";
import Avatar from "@/components/Avatar";
import ProfileDetails from "@/components/ProfileDetails";
import Badges from "@/components/Badges";

type Member = {
  id: string;
  role: string;
  full_name: string | null;
  username: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
};
type PostRow = {
  id: string;
  title: string;
  body: string;
  image_url?: string | null;
  created_at: string;
  technology_categories: { name: string } | null;
};
type ProjectRow = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  status: string;
  project_type: string;
  tech_stack: string[];
};
type Tab = "posts" | "projects" | "about";

const roleLabels: Record<string, string> = {
  student: "Student",
  developer: "Developer",
  company: "Company",
  college: "College",
  mentor: "Mentor / Professional",
  admin: "Administrator",
};

export default function MemberPage() {
  const params = useParams();
  const id = String(params.id);
  const { profile } = useProfile();

  const [member, setMember] = useState<Member | null>(null);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [totals, setTotals] = useState({ posts: 0, projects: 0 });
  const [counts, setCounts] = useState<{ followers: number; following: number } | null>(null);
  const [following, setFollowing] = useState(false);
  const [tab, setTab] = useState<Tab>("posts");
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");
  const [followError, setFollowError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      setStatus("missing");
      return;
    }
    const supabase = createClient();
    const { data: m, error: mErr } = await supabase
      .from("profiles")
      .select("id, role, full_name, username, bio, avatar_url, created_at")
      .eq("id", id)
      .maybeSingle();
    if (mErr) {
      setError(mErr.message);
      setStatus("error");
      return;
    }
    if (!m) {
      setStatus("missing");
      return;
    }

    const baseCols = "id, title, body, created_at, technology_categories(name)";
    const imageCols = "id, title, body, image_url, created_at, technology_categories(name)";
    let pr: { data: unknown; error: { message: string } | null } = await supabase
      .from("posts")
      .select(imageCols)
      .eq("author_id", id)
      .order("created_at", { ascending: false })
      .limit(20);
    if (pr.error) {
      pr = await supabase.from("posts").select(baseCols).eq("author_id", id).order("created_at", { ascending: false }).limit(20);
    }

    const projCols = "id, owner_id, title, description, status, project_type, tech_stack";
    const [owned, joinedIds, postTotal, c, f] = await Promise.all([
      supabase.from("projects").select(projCols).eq("owner_id", id).order("created_at", { ascending: false }).limit(20),
      supabase.from("project_members").select("project_id").eq("user_id", id),
      supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", id),
      supabase.rpc("follow_counts", { p_user: id }),
      supabase.from("user_follows").select("followed_id").eq("follower_id", profile.id).eq("followed_id", id).maybeSingle(),
    ]);

    let all = (owned.data ?? []) as ProjectRow[];
    const ids = (joinedIds.data ?? []).map((r: { project_id: string }) => r.project_id);
    if (ids.length > 0) {
      const joined = await supabase.from("projects").select(projCols).in("id", ids).limit(20);
      const have = new Set(all.map((p) => p.id));
      all = [...all, ...((joined.data ?? []) as ProjectRow[]).filter((p) => !have.has(p.id))];
    }

    setMember(m as Member);
    setPosts(pr.error ? [] : ((pr.data ?? []) as PostRow[]));
    setProjects(all);
    setTotals({ posts: postTotal.count ?? 0, projects: all.length });
    const row = c.data && c.data[0] ? c.data[0] : null;
    setCounts(row ? { followers: Number(row.followers), following: Number(row.following) } : null);
    setFollowing(Boolean(f.data));
    setStatus("ready");
  }, [id, profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleFollow() {
    setFollowError("");
    setBusy(true);
    const supabase = createClient();
    const result = following
      ? await supabase.from("user_follows").delete().eq("follower_id", profile.id).eq("followed_id", id)
      : await supabase.from("user_follows").insert({ follower_id: profile.id, followed_id: id });
    setBusy(false);
    if (result.error) return setFollowError("Could not update: " + result.error.message);
    await load();
  }

  if (status === "loading") return <p className="text-gray-400">Loading...</p>;
  if (status === "error") return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load this profile: {error}</p>;
  if (status === "missing" || !member) {
    return (
      <div>
        <p className="text-gray-300">This member does not exist.</p>
        <Link href="/explore" className="mt-3 inline-block text-violet-400 hover:underline">Search for members</Link>
      </div>
    );
  }

  const name = member.full_name || member.username || "Member";
  const isMe = member.id === profile.id;
  const stat = (label: string, value: number | undefined) => (
    <div className="text-center">
      <p className="text-lg font-bold text-white">{value === undefined ? "-" : value}</p>
      <p className="text-xs text-gray-400">{label}</p>
    </div>
  );
  const tabButton = (key: Tab, label: string) => (
    <button
      key={key}
      onClick={() => setTab(key)}
      className={"px-5 py-3 text-sm font-medium border-b-[3px] " + (tab === key ? "border-[#1877f2] text-[#1877f2]" : "border-transparent text-gray-400 hover:bg-white/5")}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-3xl">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111833]">
        <div className="h-32 sm:h-40" style={{ background: "linear-gradient(135deg, #1877f2 0%, #7c3aed 100%)" }} />
        <div className="px-5 pb-4">
          <div className="-mt-12 flex flex-wrap items-end gap-4">
            <div className="h-[104px] w-[104px] shrink-0 overflow-hidden rounded-full bg-white ring-4 ring-white">
              <Avatar url={member.avatar_url} name={name} size={104} />
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="truncate text-2xl font-bold">{name}</h1>
              <p className="text-sm text-gray-400">
                {member.username ? "@" + member.username + " - " : ""}
                {roleLabels[member.role] ?? member.role}
              </p>
            </div>
            <div className="pb-1">
              {isMe ? (
                <Link href="/profile" className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5">Edit profile</Link>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={toggleFollow}
                    disabled={busy}
                    className={"rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-50 " + (following ? "border border-white/20 text-gray-200 hover:bg-white/5" : "bg-gradient-to-r from-blue-500 to-violet-500 text-white hover:opacity-90")}
                  >
                    {following ? "Following" : "Follow"}
                  </button>
                  <Link href="/messages" className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5">Message</Link>
                </div>
              )}
            </div>
          </div>
          {member.bio && <p className="mt-4 line-clamp-2 text-sm text-gray-300">{member.bio}</p>}
          <div className="mt-4 grid grid-cols-4 gap-2 border-t border-white/10 pt-4">
            {stat("Posts", totals.posts)}
            {stat("Projects", totals.projects)}
            {stat("Followers", counts?.followers)}
            {stat("Following", counts?.following)}
          </div>
          <div className="mt-3"><Badges userId={member.id} isMe={isMe} compact /></div>
          <ProfileDetails userId={member.id} isMe={isMe} compact />
          {followError && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{followError}</p>}
        </div>
        <div className="flex border-t border-white/10 px-2">
          {tabButton("posts", "Posts")}
          {tabButton("projects", "Projects")}
          {tabButton("about", "About")}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {tab === "posts" && (
          <>
            {posts.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-sm text-gray-400">
                {isMe ? "You have not posted yet. Share something in the Tech Feed." : "No posts yet."}
              </div>
            )}
            {posts.map((p) => (
              <Link key={p.id} href="/feed" className="block rounded-xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
                <p className="font-medium text-white">{p.title}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {p.technology_categories ? p.technology_categories.name + " - " : ""}
                  {new Date(p.created_at).toLocaleDateString()}
                </p>
                <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-gray-300">{p.body}</p>
                {p.image_url && <img src={p.image_url} alt="" loading="lazy" className="mt-3 max-h-72 w-full rounded-lg object-cover" />}
              </Link>
            ))}
          </>
        )}

        {tab === "projects" && (
          <>
            {projects.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-sm text-gray-400">
                {isMe ? "You have no projects yet. Publish one on the Projects page." : "No projects yet."}
              </div>
            )}
            {projects.map((p) => (
              <Link key={p.id} href={"/projects/" + p.id} className="block rounded-xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">{labelFor(projectTypes, p.project_type)}</span>
                  <span className="rounded-full border border-white/10 px-2 py-0.5 text-gray-400">{labelFor(projectStatuses, p.status)}</span>
                  <span className="text-gray-400">{p.owner_id === id ? "Owner" : "Team member"}</span>
                </div>
                <p className="mt-2 font-medium text-white">{p.title}</p>
                <p className="mt-1 line-clamp-2 text-sm text-gray-300">{p.description}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {p.tech_stack.map((s) => (
                    <span key={s} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{s}</span>
                  ))}
                </div>
              </Link>
            ))}
          </>
        )}

        {tab === "about" && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-5">
            <h2 className="font-semibold text-white">About</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm text-gray-300">
              {member.bio ? member.bio : isMe ? "You have not written a bio yet. Add one from Edit profile." : "This member has not written a bio yet."}
            </p>
            <div className="mt-5"><Badges userId={member.id} isMe={isMe} /></div>
            <ProfileDetails userId={member.id} isMe={isMe} />
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex gap-3"><dt className="w-32 text-gray-400">Account type</dt><dd className="text-white">{roleLabels[member.role] ?? member.role}</dd></div>
              <div className="flex gap-3"><dt className="w-32 text-gray-400">Username</dt><dd className="text-white">{member.username ? "@" + member.username : "Not set"}</dd></div>
              <div className="flex gap-3"><dt className="w-32 text-gray-400">Member since</dt><dd className="text-white">{new Date(member.created_at).toLocaleDateString([], { year: "numeric", month: "long" })}</dd></div>
            </dl>
            {isMe && (
              <div className="mt-5 flex flex-wrap gap-4 text-sm">
                <Link href="/profile" className="text-[#1877f2] hover:underline">Edit profile</Link>
                <Link href="/interests" className="text-[#1877f2] hover:underline">Your interests</Link>
                <Link href="/settings" className="text-[#1877f2] hover:underline">Settings</Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}