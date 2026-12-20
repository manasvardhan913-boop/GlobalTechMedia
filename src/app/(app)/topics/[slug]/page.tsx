"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type Category = { id: number; slug: string; name: string };
type PostRow = {
  id: string;
  author_id: string;
  title: string;
  body: string;
  image_url?: string | null;
  created_at: string;
  profiles: { full_name: string | null; username: string | null; avatar_url: string | null } | null;
  post_likes: { user_id: string }[];
};

export default function TopicPage() {
  const params = useParams();
  const slug = String(params.slug);
  const { profile } = useProfile();

  const [cat, setCat] = useState<Category | null>(null);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [following, setFollowing] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");
  const [followMsg, setFollowMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!/^[a-z0-9-]{1,60}$/.test(slug)) {
      setStatus("missing");
      return;
    }
    const supabase = createClient();
    const c = await supabase.from("technology_categories").select("id, slug, name").eq("slug", slug).maybeSingle();
    if (c.error) {
      setError(c.error.message);
      setStatus("error");
      return;
    }
    if (!c.data) {
      setStatus("missing");
      return;
    }
    const category = c.data as Category;

    const author = "profiles!posts_author_id_fkey(full_name, username, avatar_url), post_likes(user_id)";
    let res: { data: unknown; error: { message: string } | null } = await supabase
      .from("posts")
      .select("id, author_id, title, body, image_url, created_at, " + author)
      .eq("category_id", category.id)
      .order("created_at", { ascending: false })
      .limit(30);
    if (res.error) {
      res = await supabase
        .from("posts")
        .select("id, author_id, title, body, created_at, " + author)
        .eq("category_id", category.id)
        .order("created_at", { ascending: false })
        .limit(30);
    }
    if (res.error) {
      setError(res.error.message);
      setStatus("error");
      return;
    }
    const i = await supabase.from("user_interests").select("category_id").eq("user_id", profile.id).eq("category_id", category.id).maybeSingle();
    setCat(category);
    setPosts((res.data ?? []) as PostRow[]);
    setFollowing(Boolean(i.data));
    setStatus("ready");
  }, [slug, profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleFollow() {
    if (!cat) return;
    setFollowMsg("");
    setBusy(true);
    const supabase = createClient();
    if (following) {
      const del = await supabase.from("user_interests").delete().eq("user_id", profile.id).eq("category_id", cat.id);
      setBusy(false);
      if (del.error) return setFollowMsg("Could not update: " + del.error.message);
    } else {
      const have = await supabase.from("user_interests").select("category_id", { count: "exact", head: true }).eq("user_id", profile.id);
      if (have.error) {
        setBusy(false);
        return setFollowMsg("Could not follow this topic. Did you run the interests SQL in Supabase? " + have.error.message);
      }
      if ((have.count ?? 0) >= 10) {
        setBusy(false);
        return setFollowMsg("You already follow 10 topics. Remove one on the Interests page first.");
      }
      const ins = await supabase.from("user_interests").insert({ user_id: profile.id, category_id: cat.id });
      setBusy(false);
      if (ins.error) return setFollowMsg("Could not follow this topic: " + ins.error.message);
    }
    await load();
  }

  if (status === "loading") return <div className="skeleton h-40 rounded-2xl" />;
  if (status === "error") return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load this topic: {error}</p>;
  if (status === "missing" || !cat) {
    return (
      <div>
        <p className="text-gray-300">This topic does not exist.</p>
        <Link href="/topics" className="mt-3 inline-block text-violet-400 hover:underline">Back to all topics</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <Link href="/topics" className="text-sm text-gray-400 hover:text-white">&larr; All topics</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{cat.name}</h1>
        <button
          onClick={toggleFollow}
          disabled={busy}
          className={"rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-50 " + (following ? "border border-white/20 text-gray-200 hover:bg-white/5" : "bg-gradient-to-r from-blue-500 to-violet-500 text-white hover:opacity-90")}
        >
          {following ? "Following topic" : "Follow topic"}
        </button>
      </div>
      <p className="mt-1 text-sm text-gray-400">
        {posts.length === 30 ? "The latest 30 posts" : posts.length + " post" + (posts.length === 1 ? "" : "s")} in this topic.
        {following ? " Your Home page shows this topic first." : ""}
      </p>
      {followMsg && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{followMsg}</p>}

      <div className="mt-5 space-y-3">
        {posts.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-sm text-gray-400">
            No posts in this topic yet. Be the first to share something in the <Link href="/feed" className="text-[#1877f2] hover:underline">Tech Feed</Link>.
          </div>
        )}
        {posts.map((p) => {
          const author = p.profiles?.full_name || p.profiles?.username || "Member";
          return (
            <article key={p.id} className="rounded-2xl border border-white/10 bg-[#111833] p-4">
              <Link href={"/members/" + p.author_id} className="inline-flex items-center gap-2 text-xs text-gray-400 hover:underline">
                <Avatar url={p.profiles?.avatar_url} name={author} size={22} /> {author} - {new Date(p.created_at).toLocaleDateString()}
              </Link>
              <Link href={"/posts/" + p.id} className="mt-2 block text-lg font-semibold text-white hover:underline">{p.title}</Link>
              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-gray-300">{p.body}</p>
              {p.image_url && <img src={p.image_url} alt="" loading="lazy" className="mt-3 max-h-72 w-full rounded-lg object-cover" />}
              <p className="mt-3 text-xs text-gray-400">
                {p.post_likes.length} reaction{p.post_likes.length === 1 ? "" : "s"} -{" "}
                <Link href={"/posts/" + p.id} className="text-[#1877f2] hover:underline">Open post</Link>
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}