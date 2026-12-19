"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";
import Comments from "@/components/Comments";
import ReactionBar from "@/components/ReactionBar";
import ShareButton from "@/components/ShareButton";

type PostFull = {
  id: string;
  author_id: string;
  title: string;
  body: string;
  source_url: string | null;
  image_url?: string | null;
  video_url?: string | null;
  created_at: string;
  profiles: { full_name: string | null; username: string | null; avatar_url?: string | null } | null;
  post_likes: { user_id: string; reaction?: string | null }[];
  technology_categories: { name: string } | null;
};

const AUTHOR = "profiles!posts_author_id_fkey(full_name, username, avatar_url)";
const BASE = "id, author_id, title, body, source_url, created_at, " + AUTHOR + ", technology_categories(name)";
const COLUMN_SETS = [
  BASE.replace("source_url,", "source_url, image_url, video_url,") + ", post_likes(user_id, reaction)",
  BASE.replace("source_url,", "source_url, image_url, video_url,") + ", post_likes(user_id)",
  BASE + ", post_likes(user_id)",
];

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

function VideoEmbed({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  if (!play) {
    return (
      <button
        type="button"
        onClick={() => setPlay(true)}
        className="mt-4 flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-lg bg-[#0b1020] text-sm text-gray-300 hover:bg-white/10"
      >
        <span className="text-3xl">&#9658;</span>
        <span>Play video</span>
        <span className="text-xs text-gray-500">Loads from YouTube when you click</span>
      </button>
    );
  }
  return (
    <div className="mt-4 aspect-video w-full overflow-hidden rounded-lg">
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

export default function PostPage() {
  const params = useParams();
  const id = String(params.id);
  const { profile } = useProfile();
  const [post, setPost] = useState<PostFull | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      setStatus("missing");
      return;
    }
    const supabase = createClient();
    let found: unknown = null;
    let lastError = "";
    let worked = false;
    for (const cols of COLUMN_SETS) {
      const r = await supabase.from("posts").select(cols).eq("id", id).maybeSingle();
      if (!r.error) {
        found = r.data;
        worked = true;
        break;
      }
      lastError = r.error.message;
    }
    if (!worked) {
      setError(lastError);
      setStatus("error");
      return;
    }
    if (!found) {
      setStatus("missing");
      return;
    }
    setPost(found as PostFull);
    setStatus("ready");
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (status === "loading") return <div className="skeleton h-64 rounded-2xl" />;
  if (status === "error") return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load this post: {error}</p>;
  if (status === "missing" || !post) {
    return (
      <div>
        <p className="text-gray-300">This post does not exist, or it was deleted.</p>
        <Link href="/feed" className="mt-3 inline-block text-violet-400 hover:underline">Back to the Tech Feed</Link>
      </div>
    );
  }

  const author = post.profiles?.full_name || post.profiles?.username || "Member";
  const vid = post.video_url ? youtubeId(post.video_url) : null;

  return (
    <div className="max-w-3xl">
      <Link href="/feed" className="text-sm text-gray-400 hover:text-white">&larr; Back to the Tech Feed</Link>
      <article className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-5">
        <div className="flex items-center justify-between gap-3 text-xs text-gray-400">
          <Link href={"/members/" + post.author_id} className="inline-flex items-center gap-2 hover:underline">
            <Avatar url={post.profiles?.avatar_url} name={author} size={28} /> {author}
            {" - "}
            {new Date(post.created_at).toLocaleDateString()}
          </Link>
          {post.technology_categories && (
            <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">{post.technology_categories.name}</span>
          )}
        </div>
        <h1 className="mt-3 text-2xl font-bold">{post.title}</h1>
        <p className="mt-3 whitespace-pre-wrap text-gray-300">{post.body}</p>
        {post.image_url && <img src={post.image_url} alt={"Photo for: " + post.title} className="mt-4 max-h-[36rem] w-full rounded-lg object-cover" />}
        {vid && <VideoEmbed id={vid} title={post.title} />}
        {post.source_url && (
          <a href={post.source_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-4 inline-block break-all text-sm text-blue-300 hover:underline">
            Source: {post.source_url}
          </a>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
          <ReactionBar postId={post.id} reactions={post.post_likes} myId={profile.id} onChanged={load} />
          <ShareButton path={"/posts/" + post.id} title={post.title} />
        </div>
        <Comments postId={post.id} />
      </article>
      <p className="mt-3 text-xs text-gray-500">Only logged-in members can open this link.</p>
    </div>
  );
}