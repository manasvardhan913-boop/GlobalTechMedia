"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";
import Comments from "@/components/Comments";

type Category = { id: number; slug: string; name: string };

type Post = {
  id: string;
  author_id: string;
  category_id: number;
  title: string;
  body: string;
  source_url: string | null;
  created_at: string;
  profiles: { full_name: string | null; username: string | null; avatar_url?: string | null } | null;
  post_likes: { user_id: string }[];
};

export default function FeedPage() {
  const { profile } = useProfile();
  const [categories, setCategories] = useState<Category[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<"latest" | "saved">("latest");
  const [filter, setFilter] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [posting, setPosting] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

  const loadPosts = useCallback(
    async (currentTab: "latest" | "saved", currentFilter: number | null, saved: Set<string>) => {
      const supabase = createClient();
      setLoadError("");

      if (currentTab === "saved" && saved.size === 0) {
        setPosts([]);
        setLoading(false);
        return;
      }

      let query = supabase
        .from("posts")
        .select(
          "id, author_id, category_id, title, body, source_url, created_at, profiles!posts_author_id_fkey(full_name, username, avatar_url), post_likes(user_id)"
        )
        .order("created_at", { ascending: false })
        .limit(50);

      if (currentFilter !== null) query = query.eq("category_id", currentFilter);
      if (currentTab === "saved") query = query.in("id", Array.from(saved));

      const { data, error } = await query;
      if (error) {
        setLoadError("Could not load posts: " + error.message);
      } else {
        setPosts(data as unknown as Post[]);
      }
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    async function init() {
      const supabase = createClient();
      const [cats, bms] = await Promise.all([
        supabase.from("technology_categories").select("id, slug, name").order("id"),
        supabase.from("bookmarks").select("post_id"),
      ]);
      if (cats.error) {
        setLoadError("Could not load categories. Did you run the feed SQL in Supabase? " + cats.error.message);
        setLoading(false);
        return;
      }
      setCategories(cats.data as Category[]);
      const saved = new Set<string>((bms.data ?? []).map((b: { post_id: string }) => b.post_id));
      setBookmarks(saved);
      await loadPosts("latest", null, saved);
    }
    init();
  }, [loadPosts]);

  function changeTab(next: "latest" | "saved") {
    setTab(next);
    setLoading(true);
    loadPosts(next, filter, bookmarks);
  }

  function changeFilter(next: number | null) {
    setFilter(next);
    setLoading(true);
    loadPosts(tab, next, bookmarks);
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    const t = title.trim();
    const b = body.trim();
    const url = sourceUrl.trim();

    if (t.length < 5 || t.length > 150) {
      setFormError("Title must be 5 to 150 characters.");
      return;
    }
    if (b.length < 10 || b.length > 5000) {
      setFormError("Post text must be 10 to 5000 characters.");
      return;
    }
    if (!categoryId) {
      setFormError("Please choose a technology category.");
      return;
    }
    if (url) {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
      } catch {
        setFormError("Source link must be a valid web address starting with http:// or https://");
        return;
      }
    }

    setPosting(true);
    const supabase = createClient();
    const { error } = await supabase.from("posts").insert({
      author_id: profile.id,
      category_id: Number(categoryId),
      post_type: "post",
      title: t,
      body: b,
      source_url: url || null,
    });
    setPosting(false);

    if (error) {
      setFormError(error.message);
      return;
    }
    setTitle("");
    setBody("");
    setSourceUrl("");
    setComposerOpen(false);
    await loadPosts(tab, filter, bookmarks);
  }

  async function toggleLike(post: Post) {
    const supabase = createClient();
    const liked = post.post_likes.some((l) => l.user_id === profile.id);
    if (liked) {
      await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", profile.id);
    } else {
      await supabase.from("post_likes").insert({ post_id: post.id, user_id: profile.id });
    }
    await loadPosts(tab, filter, bookmarks);
  }

  async function toggleBookmark(postId: string) {
    const supabase = createClient();
    const next = new Set(bookmarks);
    if (next.has(postId)) {
      await supabase.from("bookmarks").delete().eq("post_id", postId).eq("user_id", profile.id);
      next.delete(postId);
    } else {
      await supabase.from("bookmarks").insert({ post_id: postId, user_id: profile.id });
      next.add(postId);
    }
    setBookmarks(next);
    if (tab === "saved") await loadPosts(tab, filter, next);
  }

  async function handleDelete(postId: string) {
    if (!window.confirm("Delete this post?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) {
      setLoadError("Could not delete: " + error.message);
      return;
    }
    await loadPosts(tab, filter, bookmarks);
  }

  async function handleReport(postId: string) {
    const answer = window.prompt("Why are you reporting this post?\nType a number:\n1 = Spam\n2 = Misleading or false\n3 = Harassment\n4 = Inappropriate\n5 = Other");
    if (answer === null) return;
    const reasons: Record<string, string> = { "1": "spam", "2": "misleading", "3": "harassment", "4": "inappropriate", "5": "other" };
    const reason = reasons[answer.trim()];
    if (!reason) {
      window.alert("Please type a number from 1 to 5.");
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from("reports").insert({ reporter_id: profile.id, target_type: "post", target_id: postId, reason });
    if (error) {
      window.alert(error.code === "23505" ? "You already reported this post." : "Could not send the report: " + error.message);
      return;
    }
    window.alert("Thank you. Your report was sent to the moderators.");
  }

  const categoryName = (id: number) => categories.find((c) => c.id === id)?.name ?? "Technology";

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Tech Feed</h1>
      <p className="mt-1 text-sm text-gray-400">Technology only. Share what you learn, build and discover.</p>

      {composerOpen ? (
        <>
          <div className="mt-6 flex justify-end">
            <button type="button" onClick={() => setComposerOpen(false)} className="text-sm text-gray-400 hover:text-white">
              Close
            </button>
          </div>
          <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          placeholder="Share a technical insight, tutorial, question or project update..."
          className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
          >
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="Source link (optional)"
            className="w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400"
          />
        </div>
        {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
        <button
          type="submit"
          disabled={posting}
          className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {posting ? "Posting..." : "Post"}
        </button>
      </form>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="mt-6 flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#111833] p-4 text-left hover:bg-white/5"
        >
          <Avatar url={profile.avatar_url} name={profile.full_name} size={40} />
          <span className="flex-1 rounded-full bg-[#0b1020] px-4 py-2.5 text-sm text-gray-400">
            What are you building or learning today?
          </span>
        </button>
      )}

      <div className="mt-8 flex gap-2">
        {(["latest", "saved"] as const).map((t) => (
          <button
            key={t}
            onClick={() => changeTab(t)}
            className={
              "rounded-lg px-4 py-1.5 text-sm " +
              (tab === t ? "bg-violet-500/20 font-medium text-violet-300" : "text-gray-400 hover:bg-white/5")
            }
          >
            {t === "latest" ? "Latest" : "Saved"}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => changeFilter(null)}
          className={
            "rounded-full border px-3 py-1 text-xs " +
            (filter === null ? "border-violet-400 text-violet-300" : "border-white/10 text-gray-400 hover:border-white/30")
          }
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => changeFilter(c.id)}
            className={
              "rounded-full border px-3 py-1 text-xs " +
              (filter === c.id ? "border-violet-400 text-violet-300" : "border-white/10 text-gray-400 hover:border-white/30")
            }
          >
            {c.name}
          </button>
        ))}
      </div>

      {loadError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{loadError}</p>}

      <div className="mt-6 space-y-4">
        {loading && <p className="text-gray-400">Loading...</p>}

        {!loading && !loadError && posts.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            {tab === "saved"
              ? "You have not saved any posts here yet."
              : "No posts yet. Be the first to share something in this category."}
          </div>
        )}

        {posts.map((post) => {
          const liked = post.post_likes.some((l) => l.user_id === profile.id);
          const saved = bookmarks.has(post.id);
          const author = post.profiles?.full_name || post.profiles?.username || "Member";
          return (
            <article key={post.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <div className="flex items-center justify-between gap-3 text-xs text-gray-400">
                <span>
                  <Avatar url={post.profiles?.avatar_url} name={author} size={20} />{" "}{author}
                  {post.profiles?.username ? " (@" + post.profiles.username + ")" : ""}
                  {" - "}
                  {new Date(post.created_at).toLocaleDateString()}
                </span>
                <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">
                  {categoryName(post.category_id)}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-white">{post.title}</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">{post.body}</p>
              {post.source_url && (
                <a
                  href={post.source_url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="mt-3 inline-block break-all text-sm text-blue-300 hover:underline"
                >
                  Source: {post.source_url}
                </a>
              )}
              <div className="mt-4 flex items-center gap-4 text-sm">
                <button
                  onClick={() => toggleLike(post)}
                  className={liked ? "font-medium text-violet-300" : "text-gray-400 hover:text-white"}
                >
                  {liked ? "Liked" : "Like"} ({post.post_likes.length})
                </button>
                <button
                  onClick={() => toggleBookmark(post.id)}
                  className={saved ? "font-medium text-blue-300" : "text-gray-400 hover:text-white"}
                >
                  {saved ? "Saved" : "Save"}
                </button>
                {post.author_id !== profile.id && (
                  <button onClick={() => handleReport(post.id)} className="ml-auto text-gray-500 hover:text-red-300">
                    Report
                  </button>
                )}
                {post.author_id === profile.id && (
                  <button onClick={() => handleDelete(post.id)} className="ml-auto text-red-300 hover:text-red-200">
                    Delete
                  </button>
                )}
              </div>
            <Comments postId={post.id} /></article>
          );
        })}
      </div>
    </div>
  );
}