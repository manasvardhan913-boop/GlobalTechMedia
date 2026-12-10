"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type CommentRow = {
  id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  profiles: { full_name: string | null; username: string | null; avatar_url?: string | null } | null;
};

export default function Comments({ postId }: { postId: string }) {
  const { profile } = useProfile();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    const supabase = createClient();
    const { data, error } = await supabase
      .from("comments")
      .select("id, author_id, parent_id, body, created_at, profiles!comments_author_id_fkey(full_name, username, avatar_url)")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    setLoading(false);
    if (error) {
      setError("Could not load comments: " + error.message);
      return;
    }
    setComments(data as unknown as CommentRow[]);
    setLoaded(true);
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !loaded) await load();
  }

  async function send(parentId: string | null, raw: string) {
    const body = raw.trim();
    setError("");
    if (body.length < 1) {
      setError("Please write something first.");
      return false;
    }
    if (body.length > 2000) {
      setError("Comments must be 2000 characters or fewer.");
      return false;
    }
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      author_id: profile.id,
      parent_id: parentId,
      body,
    });
    setSending(false);
    if (error) {
      setError(error.message);
      return false;
    }
    await load();
    return true;
  }

  async function handleTopLevel(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (await send(null, text)) setText("");
  }

  async function handleReply(e: React.FormEvent<HTMLFormElement>, parentId: string) {
    e.preventDefault();
    if (await send(parentId, replyText)) {
      setReplyText("");
      setReplyTo(null);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this comment? Replies to it will be deleted too.")) return;
    const supabase = createClient();
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) {
      setError("Could not delete: " + error.message);
      return;
    }
    await load();
  }

  function renderComment(c: CommentRow) {
    const replies = comments.filter((x) => x.parent_id === c.id);
    const author = c.profiles?.full_name || c.profiles?.username || "Member";
    return (
      <div key={c.id} className="mt-3">
        <div className="rounded-lg bg-[#0b1020] p-3">
          <div className="text-xs text-gray-400">
            <Avatar url={c.profiles?.avatar_url} name={author} size={20} />{" "}{author} - {new Date(c.created_at).toLocaleDateString()}
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-gray-200">{c.body}</p>
          <div className="mt-2 flex gap-4 text-xs">
            <button
              onClick={() => {
                setReplyTo(replyTo === c.id ? null : c.id);
                setReplyText("");
                setError("");
              }}
              className="text-gray-400 hover:text-white"
            >
              Reply
            </button>
            {c.author_id === profile.id && (
              <button onClick={() => remove(c.id)} className="text-red-300 hover:text-red-200">
                Delete
              </button>
            )}
          </div>
          {replyTo === c.id && (
            <form onSubmit={(e) => handleReply(e, c.id)} className="mt-3 flex gap-2">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply..."
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111833] px-3 py-1.5 text-sm text-white outline-none focus:border-violet-400"
              />
              <button
                type="submit"
                disabled={sending}
                className="rounded-lg bg-violet-500 px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                Reply
              </button>
            </form>
          )}
        </div>
        {replies.length > 0 && (
          <div className="ml-4 border-l border-white/10 pl-3">{replies.map((r) => renderComment(r))}</div>
        )}
      </div>
    );
  }

  const roots = comments.filter((c) => c.parent_id === null);

  return (
    <div className="mt-3 border-t border-white/10 pt-3">
      <button onClick={toggle} className="text-sm text-gray-400 hover:text-white">
        {open ? "Hide comments" : "Comments"}
        {loaded ? " (" + comments.length + ")" : ""}
      </button>

      {open && (
        <div className="mt-2">
          <form onSubmit={handleTopLevel} className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add a comment..."
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-sm text-white outline-none focus:border-violet-400"
            />
            <button
              type="submit"
              disabled={sending}
              className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              Comment
            </button>
          </form>

          {error && <p className="mt-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          {loading && <p className="mt-3 text-sm text-gray-400">Loading...</p>}
          {!loading && loaded && roots.length === 0 && (
            <p className="mt-3 text-sm text-gray-500">No comments yet. Start the discussion.</p>
          )}
          {roots.map((c) => renderComment(c))}
        </div>
      )}
    </div>
  );
}