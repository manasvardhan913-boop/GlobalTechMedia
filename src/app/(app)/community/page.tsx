"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type Person = { full_name: string | null; username: string | null; avatar_url?: string | null } | null;
type Category = { id: number; name: string };
type Discussion = {
  id: string;
  author_id: string;
  category_id: number;
  title: string;
  body: string;
  created_at: string;
  profiles: Person;
  discussion_replies: { id: string; is_accepted: boolean }[];
};
type Reply = { id: string; author_id: string; body: string; is_accepted: boolean; created_at: string; profiles: Person };

const FENCE = String.fromCharCode(96).repeat(3);
const nameOf = (p: Person) => p?.full_name || p?.username || "Member";

function Rich({ text }: { text: string }) {
  const parts = text.split(FENCE);
  return (
    <div className="space-y-2">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre key={i} className="overflow-x-auto rounded-lg bg-[#0b1020] p-3 text-xs text-green-200">
            <code>{part.replace(/^(python|js|javascript|ts|typescript|java|c|cpp|csharp|html|css|sql|bash|sh|json|go|rust|php|ruby)\n/i, "").replace(/^\n/, "")}</code>
          </pre>
        ) : (
          part.trim() !== "" && <p key={i} className="whitespace-pre-wrap">{part.trim()}</p>
        )
      )}
    </div>
  );
}

export default function CommunityPage() {
  const { profile } = useProfile();
  const isAdmin = profile.role === "admin";
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [unanswered, setUnanswered] = useState(false);
  const [solvedOnly, setSolvedOnly] = useState(false);

  const [openId, setOpenId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    setLoadError("");
    const [d, c] = await Promise.all([
      supabase
        .from("discussions")
        .select("id, author_id, category_id, title, body, created_at, profiles!discussions_author_id_fkey(full_name, username, avatar_url), discussion_replies(id, is_accepted)")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("technology_categories").select("id, name").order("id"),
    ]);
    if (d.error) {
      setLoadError("Could not load discussions. Did you run the community SQL in Supabase? " + d.error.message);
    } else {
      setItems(d.data as unknown as Discussion[]);
    }
    setCategories((c.data ?? []) as Category[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function loadReplies(id: string) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("discussion_replies")
      .select("id, author_id, body, is_accepted, created_at, profiles!discussion_replies_author_id_fkey(full_name, username, avatar_url)")
      .eq("discussion_id", id)
      .order("created_at", { ascending: true });
    if (error) return setActionError("Could not load replies: " + error.message);
    setReplies(data as unknown as Reply[]);
  }

  async function toggleOpen(id: string) {
    setActionError("");
    setReplyText("");
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    setReplies([]);
    await loadReplies(id);
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    const t = title.trim();
    const b = body.trim();
    if (t.length < 8 || t.length > 150) return setFormError("Title must be 8 to 150 characters.");
    if (b.length < 10 || b.length > 5000) return setFormError("Details must be 10 to 5000 characters.");
    if (!categoryId) return setFormError("Please choose a technology topic.");
    setCreating(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("discussions")
      .insert({ author_id: profile.id, category_id: Number(categoryId), title: t, body: b });
    setCreating(false);
    if (error) return setFormError("Could not post: " + error.message);
    setTitle("");
    setBody("");
    setShowForm(false);
    await load();
  }

  async function postReply(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    setActionError("");
    const b = replyText.trim();
    if (b.length < 2 || b.length > 3000) return setActionError("Reply must be 2 to 3000 characters.");
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.from("discussion_replies").insert({ discussion_id: id, author_id: profile.id, body: b });
    setSending(false);
    if (error) return setActionError("Could not reply: " + error.message);
    setReplyText("");
    await loadReplies(id);
    await load();
  }

  async function toggleAccepted(r: Reply, id: string) {
    setActionError("");
    const supabase = createClient();
    const { data, error } = await supabase.from("discussion_replies").update({ is_accepted: !r.is_accepted }).eq("id", r.id).select("id");
    if (error || !data || data.length === 0) return setActionError(error?.message ?? "Only the person who asked can mark the answer.");
    await loadReplies(id);
    await load();
  }

  async function removeDiscussion(id: string) {
    if (!window.confirm("Delete this discussion and all its replies?")) return;
    const supabase = createClient();
    const { data, error } = await supabase.from("discussions").delete().eq("id", id).select("id");
    if (error || !data || data.length === 0) return setActionError(error?.message ?? "You are not allowed to delete this.");
    setOpenId(null);
    await load();
  }

  async function removeReply(r: Reply, id: string) {
    if (!window.confirm("Delete this reply?")) return;
    const supabase = createClient();
    const { data, error } = await supabase.from("discussion_replies").delete().eq("id", r.id).select("id");
    if (error || !data || data.length === 0) return setActionError(error?.message ?? "You are not allowed to delete this.");
    await loadReplies(id);
    await load();
  }

  async function report(type: "discussion" | "reply", targetId: string) {
    const answer = window.prompt("Why are you reporting this?\nType a number:\n1 = Spam\n2 = Misleading or false\n3 = Harassment\n4 = Inappropriate\n5 = Other");
    if (answer === null) return;
    const reasons: Record<string, string> = { "1": "spam", "2": "misleading", "3": "harassment", "4": "inappropriate", "5": "other" };
    const reason = reasons[answer.trim()];
    if (!reason) return window.alert("Please type a number from 1 to 5.");
    const supabase = createClient();
    const { error } = await supabase.from("reports").insert({ reporter_id: profile.id, target_type: type, target_id: targetId, reason });
    if (error) return window.alert(error.code === "23505" ? "You already reported this." : "Could not send the report: " + error.message);
    window.alert("Thank you. Your report was sent to the moderators.");
  }

  const term = search.trim().toLowerCase();
  const shown = items.filter((d) => {
    if (filterCat && String(d.category_id) !== filterCat) return false;
    if (unanswered && d.discussion_replies.length > 0) return false;
    if (solvedOnly && !d.discussion_replies.some((r) => r.is_accepted)) return false;
    if (term && !(d.title.toLowerCase().includes(term) || d.body.toLowerCase().includes(term))) return false;
    return true;
  });
  const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? "Technology";

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Community</h1>
          <p className="mt-1 text-sm text-gray-400">Ask technical questions, share solutions and discuss technology.</p>
          <a href="/community/helpers" className="mt-1 inline-block text-sm text-[#1877f2] hover:underline">See top helpers</a>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="shrink-0 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          {showForm ? "Close" : "Ask a question"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Question or topic title" className={input} />
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={input}>
            <option value="">Choose a technology topic</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
            placeholder="Explain your question. To share code, put it between two lines that each contain three backtick characters."
            className={input}
          />
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button type="submit" disabled={creating} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {creating ? "Posting..." : "Post question"}
          </button>
        </form>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} maxLength={100} placeholder="Search discussions..." className={input} />
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className={input}>
          <option value="">All topics</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-300">
        <label className="flex items-center gap-2"><input type="checkbox" checked={unanswered} onChange={(e) => setUnanswered(e.target.checked)} /> Unanswered</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={solvedOnly} onChange={(e) => setSolvedOnly(e.target.checked)} /> Solved</label>
      </div>

      {loadError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{loadError}</p>}
      {actionError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{actionError}</p>}

      <div className="mt-6 space-y-4">
        {loading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-32 rounded-2xl" />
            ))}
          </div>
        )}
        {!loading && !loadError && shown.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            No discussions found. Ask the first question.
          </div>
        )}
        {shown.map((d) => {
          const solved = d.discussion_replies.some((r) => r.is_accepted);
          const open = openId === d.id;
          return (
            <article key={d.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">{catName(d.category_id)}</span>
                {solved && <span className="rounded-full border border-green-400/30 bg-green-400/10 px-2 py-0.5 text-green-300">Solved</span>}
              </div>
              <button onClick={() => toggleOpen(d.id)} className="mt-3 block text-left text-lg font-semibold text-white hover:underline">
                {d.title}
              </button>
              <p className="mt-1 text-xs text-gray-400">
                <Avatar url={d.profiles?.avatar_url} name={nameOf(d.profiles)} size={20} />{" "}{nameOf(d.profiles)} - {new Date(d.created_at).toLocaleDateString()} - {d.discussion_replies.length} repl{d.discussion_replies.length === 1 ? "y" : "ies"}
              </p>

              {open && (
                <div className="mt-4 border-t border-white/10 pt-4">
                  <div className="text-sm text-gray-300"><Rich text={d.body} /></div>
                  <div className="mt-3 flex gap-4 text-xs">
                    {(d.author_id === profile.id || isAdmin) && (
                      <button onClick={() => removeDiscussion(d.id)} className="text-red-300 hover:text-red-200">Delete</button>
                    )}
                    {d.author_id !== profile.id && (
                      <button onClick={() => report("discussion", d.id)} className="text-gray-500 hover:text-red-300">Report</button>
                    )}
                  </div>

                  <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-gray-500">Replies</h3>
                  <div className="mt-2 space-y-3">
                    {replies.length === 0 && <p className="text-sm text-gray-400">No replies yet. Be the first to help.</p>}
                    {replies.map((r) => (
                      <div key={r.id} className={"rounded-xl p-3 " + (r.is_accepted ? "border border-green-400/40 bg-green-400/5" : "bg-[#0b1020]")}>
                        <p className="text-xs text-gray-400">
                          <Avatar url={r.profiles?.avatar_url} name={nameOf(r.profiles)} size={20} />{" "}{nameOf(r.profiles)} - {new Date(r.created_at).toLocaleDateString()}
                          {r.is_accepted && <span className="ml-2 text-green-300">Accepted answer</span>}
                        </p>
                        <div className="mt-1 text-sm text-gray-200"><Rich text={r.body} /></div>
                        <div className="mt-2 flex gap-4 text-xs">
                          {d.author_id === profile.id && (
                            <button onClick={() => toggleAccepted(r, d.id)} className="text-green-300 hover:text-green-200">
                              {r.is_accepted ? "Remove accepted mark" : "Mark as answer"}
                            </button>
                          )}
                          {(r.author_id === profile.id || isAdmin) && (
                            <button onClick={() => removeReply(r, d.id)} className="text-red-300 hover:text-red-200">Delete</button>
                          )}
                          {r.author_id !== profile.id && (
                            <button onClick={() => report("reply", r.id)} className="text-gray-500 hover:text-red-300">Report</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={(e) => postReply(e, d.id)} className="mt-4 space-y-2">
                    <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={3} placeholder="Write a helpful reply..." className={input} />
                    <button type="submit" disabled={sending} className="rounded-lg bg-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
                      {sending ? "Sending..." : "Reply"}
                    </button>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}