"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type Member = {
  id: string;
  role: string;
  full_name: string | null;
  username: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
};
type PostRow = { id: string; title: string; body: string; created_at: string; technology_categories: { name: string } | null };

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
  const [counts, setCounts] = useState<{ followers: number; following: number } | null>(null);
  const [following, setFollowing] = useState(false);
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
    const [p, c, f] = await Promise.all([
      supabase
        .from("posts")
        .select("id, title, body, created_at, technology_categories(name)")
        .eq("author_id", id)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase.rpc("follow_counts", { p_user: id }),
      supabase.from("user_follows").select("followed_id").eq("follower_id", profile.id).eq("followed_id", id).maybeSingle(),
    ]);
    setMember(m as Member);
    setPosts((p.data ?? []) as unknown as PostRow[]);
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

  return (
    <div className="max-w-3xl">
      <div className="rounded-2xl border border-white/10 bg-[#111833] p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar url={member.avatar_url} name={name} size={96} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">{name}</h1>
            <p className="text-sm text-gray-400">
              {member.username ? "@" + member.username + " - " : ""}
              {roleLabels[member.role] ?? member.role}
            </p>
            {counts && (
              <p className="mt-1 text-sm text-gray-400">
                <span className="font-semibold text-white">{counts.followers}</span> follower{counts.followers === 1 ? "" : "s"} -{" "}
                <span className="font-semibold text-white">{counts.following}</span> following
              </p>
            )}
          </div>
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
        {member.bio && <p className="mt-4 whitespace-pre-wrap text-sm text-gray-300">{member.bio}</p>}
        <p className="mt-3 text-xs text-gray-500">Member since {new Date(member.created_at).toLocaleDateString()}</p>
        {followError && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{followError}</p>}
      </div>

      <h2 className="mt-8 text-xl font-semibold">Recent posts</h2>
      <div className="mt-3 space-y-3">
        {posts.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-6 text-center text-sm text-gray-400">No posts yet.</div>
        )}
        {posts.map((p) => (
          <Link key={p.id} href="/feed" className="block rounded-xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
            <p className="font-medium text-white">{p.title}</p>
            <p className="mt-0.5 text-xs text-gray-400">
              {p.technology_categories ? p.technology_categories.name + " - " : ""}
              {new Date(p.created_at).toLocaleDateString()}
            </p>
            <p className="mt-2 line-clamp-2 text-sm text-gray-300">{p.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}