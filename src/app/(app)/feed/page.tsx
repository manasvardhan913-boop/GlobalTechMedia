"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Comments from "@/components/Comments";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import ReactionBar from "@/components/ReactionBar";
import ShareButton from "@/components/ShareButton";

type Category = { id: number; slug: string; name: string };

type Post = {
  id: string;
  author_id: string;
  category_id: number;
  title: string;
  body: string;
  source_url: string | null;
  image_url?: string | null;
  video_url?: string | null;
  created_at: string;
  profiles: { full_name: string | null; username: string | null; avatar_url?: string | null } | null;
  post_likes: { user_id: string; reaction?: string | null }[];
};

const BASE_COLS =
  "id, author_id, category_id, title, body, source_url, created_at, profiles!posts_author_id_fkey(full_name, username, avatar_url), post_likes(user_id)";
const MEDIA_COLS =
  "id, author_id, category_id, title, body, source_url, image_url, video_url, created_at, profiles!posts_author_id_fkey(full_name, username, avatar_url), post_likes(user_id, reaction)";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const imageTypes = ["image/jpeg", "image/png", "image/webp"];

function youtubeId(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else if (u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/")) id = u.pathname.split("/")[2];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function imagePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = "/post-images/";
  const i = url.indexOf(marker);
  return i === -1 ? null : url.slice(i + marker.length);
}

function VideoEmbed({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  if (!play) {
    return (
      <button
        type="button"
        onClick={() => setPlay(true)}
        className="mt-3 flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-lg bg-[#0b1020] text-sm text-gray-300 hover:bg-white/10"
      >
        <span className="text-3xl">&#9658;</span>
        <span>Play video</span>
        <span className="text-xs text-gray-500">Loads from YouTube when you click</span>
      </button>
    );
  }
  return (
    <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg">
      <iframe
        src={"https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1"}
        title={title}
        className="h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}

export default function FeedPage() {
  const { profile } = useProfile();
  const [categories, setCategories] = useState<Category[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<"latest" | "saved">("latest");
  const [filter, setFilter] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [mediaEnabled, setMediaEnabled] = useState(false);
  const searchRef = useRef("");
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [trending, setTrending] = useState<{ id: number; count: number }[]>([]);

  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [formError, setFormError] = useState("");
  const [posting, setPosting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadPosts = useCallback(
    async (currentTab: "latest" | "saved", currentFilter: number | null, saved: Set<string>) => {
      const supabase = createClient();
      setLoadError("");

      if (currentTab === "saved" && saved.size === 0) {
        setPosts([]);
        setLoading(false);
        return;
      }

      const build = (cols: string) => {
        let q = supabase.from("posts").select(cols).order("created_at", { ascending: false }).limit(50);
        if (currentFilter !== null) q = q.eq("category_id", currentFilter);
        const term = searchRef.current.trim().replace(/[%_,()*\\]/g, " ").trim();
        if (term) q = q.or("title.ilike.%" + term + "%,body.ilike.%" + term + "%");
        if (currentTab === "saved") q = q.in("id", Array.from(saved));
        return q;
      };

      let res = await build(MEDIA_COLS);
      if (res.error) {
        const fallback = await build(BASE_COLS);
        if (fallback.error) {
          setLoadError("Could not load posts: " + fallback.error.message);
          setLoading(false);
          return;
        }
        res = fallback;
        setMediaEnabled(false);
      } else {
        setMediaEnabled(true);
      }
      setPosts(res.data as unknown as Post[]);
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

      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const recent = await supabase.from("posts").select("category_id").gte("created_at", since).limit(1000);
      if (!recent.error && recent.data) {
        const counts = new Map<number, number>();
        for (const r of recent.data as { category_id: number }[]) {
          counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1);
        }
        setTrending(
          Array.from(counts.entries())
            .map(([id, count]) => ({ id, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)
        );
      }
    }
    init();
  }, [loadPosts]);

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    searchRef.current = search;
    setActiveSearch(search.trim());
    setLoading(true);
    loadPosts(tab, filter, bookmarks);
  }

  function clearSearch() {
    setSearch("");
    searchRef.current = "";
    setActiveSearch("");
    setLoading(true);
    loadPosts(tab, filter, bookmarks);
  }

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

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setFormError("");
    if (!file) return;
    if (!imageTypes.includes(file.type)) return setFormError("Please choose a JPG, PNG or WebP photo.");
    if (file.size > MAX_IMAGE_BYTES) return setFormError("The photo must be 5 MB or smaller.");
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function clearImage() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview("");
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    const t = title.trim();
    const b = body.trim();
    const url = sourceUrl.trim();
    const vid = videoUrl.trim();

    if (t.length < 5 || t.length > 150) return setFormError("Title must be 5 to 150 characters.");
    if (b.length < 10 || b.length > 5000) return setFormError("Post text must be 10 to 5000 characters.");
    if (!categoryId) return setFormError("Please choose a technology category.");
    if (url) {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
      } catch {
        return setFormError("Source link must be a valid web address starting with http:// or https://");
      }
    }
    let videoCanonical: string | null = null;
    if (vid) {
      const id = youtubeId(vid);
      if (!id) return setFormError("Video links must be YouTube links, for example https://www.youtube.com/watch?v=...");
      videoCanonical = "https://www.youtube.com/watch?v=" + id;
    }

    setPosting(true);
    const supabase = createClient();
    let imageUrl: string | null = null;
    let uploadedPath: string | null = null;
    if (imageFile) {
      const ext = imageFile.type === "image/png" ? "png" : imageFile.type === "image/webp" ? "webp" : "jpg";
      const path = profile.id + "/" + Date.now() + "." + ext;
      const up = await supabase.storage.from("post-images").upload(path, imageFile, { contentType: imageFile.type, upsert: false });
      if (up.error) {
        setPosting(false);
        return setFormError("Photo upload failed: " + up.error.message);
      }
      uploadedPath = path;
      imageUrl = supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
    }

    const row: Record<string, unknown> = {
      author_id: profile.id,
      category_id: Number(categoryId),
      post_type: "post",
      title: t,
      body: b,
      source_url: url || null,
    };
    if (mediaEnabled) {
      row.image_url = imageUrl;
      row.video_url = videoCanonical;
    }
    const { error } = await supabase.from("posts").insert(row);
    setPosting(false);

    if (error) {
      if (uploadedPath) await supabase.storage.from("post-images").remove([uploadedPath]);
      return setFormError(error.message);
    }
    setTitle("");
    setBody("");
    setSourceUrl("");
    setVideoUrl("");
    clearImage();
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

  async function handleDelete(post: Post) {
    if (!window.confirm("Delete this post?")) return;
    const supabase = createClient();
    const { data, error } = await supabase.from("posts").delete().eq("id", post.id).select("id");
    if (error || !data || data.length === 0) {
      setLoadError("Could not delete: " + (error?.message ?? "you are not allowed to delete this post."));
      return;
    }
    const path = imagePath(post.image_url);
    if (path) await supabase.storage.from("post-images").remove([path]);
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
  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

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
          <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className={input} />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="Share a technical insight, tutorial, question or project update..."
              className={input}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={input}>
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="Source link (optional)" className={input} />
            </div>

            {mediaEnabled && (
              <>
                <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="YouTube video link (optional)" className={input} />
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImage} className="hidden" />
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5">
                    {imageFile ? "Change photo" : "Add a photo"}
                  </button>
                  <span className="text-xs text-gray-500">JPG, PNG or WebP, up to 5 MB. Photos are visible to anyone with the link.</span>
                </div>
                {imagePreview && (
                  <div className="relative inline-block">
                    <img src={imagePreview} alt="Selected photo preview" className="max-h-60 rounded-lg" />
                    <button type="button" onClick={clearImage} className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
                      Remove
                    </button>
                  </div>
                )}
              </>
            )}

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

      {trending.length > 0 && (
        <div className="mt-8">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Most active categories this week</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {trending.map((tr) => (
              <button
                key={tr.id}
                onClick={() => changeFilter(tr.id)}
                className="rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1 text-xs text-blue-300 hover:bg-blue-400/20"
              >
                {categoryName(tr.id)} ({tr.count})
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSearch} className="mt-6 flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={100}
          placeholder="Search posts by keyword..."
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111833] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <button type="submit" className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90">
          Search
        </button>
        {activeSearch && (
          <button type="button" onClick={clearSearch} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-300 hover:bg-white/5">
            Clear
          </button>
        )}
      </form>

      <div className="mt-6 flex gap-2">
        {(["latest", "saved"] as const).map((t) => (
          <button
            key={t}
            onClick={() => changeTab(t)}
            className={"rounded-lg px-4 py-1.5 text-sm " + (tab === t ? "bg-violet-500/20 font-medium text-violet-300" : "text-gray-400 hover:bg-white/5")}
          >
            {t === "latest" ? "Latest" : "Saved"}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => changeFilter(null)}
          className={"rounded-full border px-3 py-1 text-xs " + (filter === null ? "border-violet-400 text-violet-300" : "border-white/10 text-gray-400 hover:border-white/30")}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => changeFilter(c.id)}
            className={"rounded-full border px-3 py-1 text-xs " + (filter === c.id ? "border-violet-400 text-violet-300" : "border-white/10 text-gray-400 hover:border-white/30")}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loadError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{loadError}</p>}

      <div className="mt-6 space-y-4">
        {loading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-32 rounded-2xl" />
            ))}
          </div>
        )}

        {!loading && !loadError && posts.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            {tab === "saved"
              ? "You have not saved any posts here yet."
              : activeSearch
                ? "No posts match your search."
                : "No posts yet. Be the first to share something in this category."}
          </div>
        )}

        {posts.map((post) => {
          const liked = post.post_likes.some((l) => l.user_id === profile.id);
          const saved = bookmarks.has(post.id);
          const author = post.profiles?.full_name || post.profiles?.username || "Member";
          const vid = post.video_url ? youtubeId(post.video_url) : null;
          return (
            <article key={post.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <div className="flex items-center justify-between gap-3 text-xs text-gray-400">
                <span>
                  <Link href={"/members/" + post.author_id} className="hover:underline"><Avatar url={post.profiles?.avatar_url} name={author} size={20} /> {author}</Link>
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
              {post.image_url && (
                <img src={post.image_url} alt={"Photo for: " + post.title} loading="lazy" className="mt-3 max-h-[32rem] w-full rounded-lg object-cover" />
              )}
              {vid && <VideoEmbed id={vid} title={post.title} />}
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
                <ReactionBar postId={post.id} reactions={post.post_likes} myId={profile.id} onChanged={() => loadPosts(tab, filter, bookmarks)} />
                <button onClick={() => toggleBookmark(post.id)} className={saved ? "font-medium text-blue-300" : "text-gray-400 hover:text-white"}>
                  {saved ? "Saved" : "Save"}</button><ShareButton path={"/posts/" + post.id} title={post.title} />
                {post.author_id !== profile.id && (
                  <button onClick={() => handleReport(post.id)} className="ml-auto text-gray-500 hover:text-red-300">
                    Report
                  </button>
                )}
                {post.author_id === profile.id && (
                  <button onClick={() => handleDelete(post)} className="ml-auto text-red-300 hover:text-red-200">
                    Delete
                  </button>
                )}
              </div>
              <Comments postId={post.id} />
            </article>
          );
        })}
      </div>
    </div>
  );
}