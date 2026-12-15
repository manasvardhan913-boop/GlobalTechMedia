"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type Person = { id: string; full_name: string | null; username: string | null; role: string; avatar_url: string | null };
type PostRow = {
  id: string;
  author_id: string;
  title: string;
  body: string;
  image_url?: string | null;
  created_at: string;
  profiles: { full_name: string | null; username: string | null; avatar_url: string | null } | null;
  technology_categories: { name: string } | null;
};

const roleLabels: Record<string, string> = {
  student: "Student",
  developer: "Developer",
  company: "Company",
  college: "College",
  mentor: "Mentor / Professional",
};

export default function FollowingPage() {
  const { profile } = useProfile();
  const [count, setCount] = useState(0);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [suggested, setSuggested] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const f = await supabase.from("user_follows").select("followed_id").eq("follower_id", profile.id);
      if (f.error) {
        setError("Could not load who you follow. Did you run the following SQL in Supabase? " + f.error.message);
        setLoading(false);
        return;
      }
      const ids = (f.data ?? []).map((r: { followed_id: string }) => r.followed_id);
      setCount(ids.length);

      if (ids.length > 0) {
        const withMedia =
          "id, author_id, title, body, image_url, created_at, profiles!posts_author_id_fkey(full_name, username, avatar_url), technology_categories(name)";
        const plain =
          "id, author_id, title, body, created_at, profiles!posts_author_id_fkey(full_name, username, avatar_url), technology_categories(name)";
        let res: { data: unknown; error: { message: string } | null } = await supabase.from("posts").select(withMedia).in("author_id", ids).order("created_at", { ascending: false }).limit(30);
        if (res.error) {
          res = await supabase.from("posts").select(plain).in("author_id", ids).order("created_at", { ascending: false }).limit(30);
        }
        if (res.error) setError("Could not load posts: " + res.error.message);
        else setPosts(res.data as unknown as PostRow[]);
      }

      const s = await supabase
        .from("profiles")
        .select("id, full_name, username, role, avatar_url")
        .neq("role", "admin")
        .neq("id", profile.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!s.error) {
        const have = new Set(ids);
        setSuggested(((s.data ?? []) as Person[]).filter((p) => !have.has(p.id)).slice(0, 8));
      }
      setLoading(false);
    }
    load();
  }, [profile.id]);

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Following</h1>
      <p className="mt-1 text-sm text-gray-400">Recent posts from the people you follow.</p>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="mt-6 text-gray-400">Loading...</p>}

      {!loading && !error && count === 0 && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-6 text-sm text-gray-300">
          You are not following anyone yet. Open a member&apos;s profile and click Follow, or start with the suggestions below.
        </div>
      )}
      {!loading && !error && count > 0 && posts.length === 0 && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-6 text-sm text-gray-300">
          The people you follow have not posted yet.
        </div>
      )}

      <div className="mt-6 space-y-4">
        {posts.map((p) => {
          const author = p.profiles?.full_name || p.profiles?.username || "Member";
          return (
            <article key={p.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <Link href={"/members/" + p.author_id} className="inline-flex items-center gap-2 text-xs text-gray-400 hover:underline">
                <Avatar url={p.profiles?.avatar_url} name={author} size={24} /> {author}
                {" - "}
                {new Date(p.created_at).toLocaleDateString()}
                {p.technology_categories ? " - " + p.technology_categories.name : ""}
              </Link>
              <h2 className="mt-3 text-lg font-semibold text-white">{p.title}</h2>
              <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm text-gray-300">{p.body}</p>
              {p.image_url && <img src={p.image_url} alt="" loading="lazy" className="mt-3 max-h-80 w-full rounded-lg object-cover" />}
              <Link href="/feed" className="mt-3 inline-block text-sm text-blue-300 hover:underline">Open the Tech Feed to like or comment</Link>
            </article>
          );
        })}
      </div>

      {!loading && suggested.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">People you may want to follow</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {suggested.map((p) => (
              <Link key={p.id} href={"/members/" + p.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#111833] p-3 hover:border-violet-400/50">
                <Avatar url={p.avatar_url} name={p.full_name || p.username} size={44} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-white">{p.full_name || p.username || "Member"}</span>
                  <span className="block text-xs text-gray-400">{roleLabels[p.role] ?? p.role}</span>
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}