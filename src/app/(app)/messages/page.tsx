"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Person = { id: string; full_name: string | null; username: string | null; role: string };
type Conversation = {
  id: string;
  user_a: string;
  user_b: string;
  initiated_by: string;
  status: string;
  created_at: string;
  a: Person | null;
  b: Person | null;
};
type Message = { id: string; sender_id: string; body: string; created_at: string; read_at: string | null };

const nameOf = (p: Person | null | undefined) => p?.full_name || p?.username || "Member";
const roleLabels: Record<string, string> = {
  student: "Student",
  developer: "Developer",
  company: "Company",
  college: "College",
  mentor: "Mentor / Professional",
  admin: "Administrator",
};
const roleLabel = (r: string | undefined) => (r ? roleLabels[r] ?? r : "Member");

export default function MessagesPage() {
  const { profile } = useProfile();
  const [convos, setConvos] = useState<Conversation[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [openId, setOpenId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const [showNew, setShowNew] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);
  const [target, setTarget] = useState<Person | null>(null);
  const [intro, setIntro] = useState("");
  const [newError, setNewError] = useState("");
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [c, u, b] = await Promise.all([
      supabase
        .from("conversations")
        .select(
          "id, user_a, user_b, initiated_by, status, created_at, a:profiles!conversations_user_a_fkey(id, full_name, username, role), b:profiles!conversations_user_b_fkey(id, full_name, username, role)"
        )
        .or("user_a.eq." + profile.id + ",user_b.eq." + profile.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("messages").select("conversation_id").is("read_at", null).neq("sender_id", profile.id).limit(500),
      supabase.from("user_blocks").select("blocked_id"),
    ]);
    if (c.error) {
      setLoadError("Could not load messages. Did you run the messages SQL in Supabase? " + c.error.message);
    } else {
      setLoadError("");
      setConvos(c.data as unknown as Conversation[]);
    }
    const counts: Record<string, number> = {};
    ((u.data ?? []) as { conversation_id: string }[]).forEach((m) => {
      counts[m.conversation_id] = (counts[m.conversation_id] ?? 0) + 1;
    });
    setUnread(counts);
    setBlocked(new Set(((b.data ?? []) as { blocked_id: string }[]).map((x) => x.blocked_id)));
    setLoading(false);
  }, [profile.id]);

  const loadMessages = useCallback(async (id: string) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .select("id, sender_id, body, created_at, read_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true })
      .limit(300);
    if (error) {
      setActionError("Could not load messages: " + error.message);
      return;
    }
    setMessages(data as Message[]);
    await supabase.rpc("mark_messages_read", { p_conversation: id });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!openId) return;
    const timer = setInterval(() => {
      loadMessages(openId);
      load();
    }, 10000);
    return () => clearInterval(timer);
  }, [openId, loadMessages, load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const otherOf = (c: Conversation) => (c.user_a === profile.id ? c.b : c.a);
  const otherIdOf = (c: Conversation) => (c.user_a === profile.id ? c.user_b : c.user_a);

  async function openConversation(c: Conversation) {
    setActionError("");
    setText("");
    setMessages([]);
    setOpenId(c.id);
    await loadMessages(c.id);
    await load();
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!openId) return;
    setActionError("");
    const body = text.trim();
    if (body.length < 1 || body.length > 2000) return setActionError("Messages must be 1 to 2000 characters.");
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("send_message", { p_conversation: openId, p_body: body });
    setSending(false);
    if (error) return setActionError(error.message);
    setText("");
    await loadMessages(openId);
  }

  async function respond(c: Conversation, accept: boolean) {
    setActionError("");
    const supabase = createClient();
    const { error } = await supabase.rpc("respond_to_request", { p_conversation: c.id, p_accept: accept });
    if (error) return setActionError(error.message);
    if (!accept) setOpenId(null);
    await load();
  }

  async function block(c: Conversation) {
    if (!window.confirm("Block " + nameOf(otherOf(c)) + "? They will not be able to message you.")) return;
    setActionError("");
    const supabase = createClient();
    const { error } = await supabase.from("user_blocks").insert({ blocker_id: profile.id, blocked_id: otherIdOf(c) });
    if (error) return setActionError("Could not block: " + error.message);
    await load();
  }

  async function unblock(c: Conversation) {
    const supabase = createClient();
    await supabase.from("user_blocks").delete().eq("blocker_id", profile.id).eq("blocked_id", otherIdOf(c));
    await load();
  }

  async function report(c: Conversation) {
    const answer = window.prompt("Why are you reporting this conversation?\nType a number:\n1 = Spam\n2 = Misleading or false\n3 = Harassment\n4 = Inappropriate\n5 = Other");
    if (answer === null) return;
    const reasons: Record<string, string> = { "1": "spam", "2": "misleading", "3": "harassment", "4": "inappropriate", "5": "other" };
    const reason = reasons[answer.trim()];
    if (!reason) return window.alert("Please type a number from 1 to 5.");
    const supabase = createClient();
    const { error } = await supabase
      .from("reports")
      .insert({ reporter_id: profile.id, target_type: "conversation", target_id: c.id, reason });
    if (error) return window.alert(error.code === "23505" ? "You already reported this conversation." : "Could not send the report: " + error.message);
    window.alert("Thank you. Your report was sent to the moderators.");
  }

  async function searchMembers(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNewError("");
    const clean = q.trim().replace(/[%_,()*\\]/g, " ").trim();
    if (clean.length < 2) return setNewError("Type at least 2 letters.");
    setSearching(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, username, role")
      .or("full_name.ilike.%" + clean + "%,username.ilike.%" + clean + "%")
      .neq("id", profile.id)
      .limit(8);
    setSearching(false);
    if (error) return setNewError(error.message);
    setResults(data as Person[]);
    if ((data ?? []).length === 0) setNewError("No members found.");
  }

  async function startConversation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target) return;
    setNewError("");
    const body = intro.trim();
    if (body.length < 1 || body.length > 300) return setNewError("The first message must be 1 to 300 characters.");
    setStarting(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("start_conversation", { p_user: target.id, p_message: body });
    setStarting(false);
    if (error) return setNewError(error.message);
    setShowNew(false);
    setTarget(null);
    setResults([]);
    setQ("");
    setIntro("");
    await load();
    setOpenId(data as string);
    setMessages([]);
    await loadMessages(data as string);
  }

  const incoming = convos.filter((c) => c.status === "pending" && c.initiated_by !== profile.id);
  const active = convos.filter((c) => c.status === "accepted");
  const sent = convos.filter((c) => c.status === "pending" && c.initiated_by === profile.id);
  const current = convos.find((c) => c.id === openId) ?? null;

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  function row(c: Conversation, tag?: string) {
    const o = otherOf(c);
    const n = unread[c.id] ?? 0;
    return (
      <button
        key={c.id}
        onClick={() => openConversation(c)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111833] p-4 text-left hover:border-violet-400/50"
      >
        <span className="min-w-0">
          <span className="block truncate font-medium text-white">{nameOf(o)}</span>
          <span className="block text-xs text-gray-400">{roleLabel(o?.role)}{tag ? " - " + tag : ""}</span>
        </span>
        {n > 0 && <span className="shrink-0 rounded-full bg-violet-500 px-2 py-0.5 text-xs font-semibold text-white">{n} new</span>}
      </button>
    );
  }

  if (openId) {
    if (!current) {
      return (
        <div className="max-w-2xl">
          <button onClick={() => setOpenId(null)} className="text-sm text-gray-400 hover:text-white">&larr; All messages</button>
          <p className="mt-4 text-gray-400">Loading...</p>
        </div>
      );
    }
    const o = otherOf(current);
    const iBlocked = blocked.has(otherIdOf(current));
    const isIncoming = current.status === "pending" && current.initiated_by !== profile.id;
    const isMineWaiting = current.status === "pending" && current.initiated_by === profile.id;
    const lastMineIndex = messages.map((m) => m.sender_id).lastIndexOf(profile.id);

    return (
      <div className="max-w-2xl">
        <button onClick={() => { setOpenId(null); load(); }} className="text-sm text-gray-400 hover:text-white">&larr; All messages</button>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{nameOf(o)}</h1>
            <p className="text-xs text-gray-400">{roleLabel(o?.role)}{o?.username ? " - @" + o.username : ""}</p>
          </div>
          <div className="flex gap-4 text-sm">
            {iBlocked ? (
              <button onClick={() => unblock(current)} className="text-blue-300 hover:underline">Unblock</button>
            ) : (
              <button onClick={() => block(current)} className="text-red-300 hover:text-red-200">Block</button>
            )}
            <button onClick={() => report(current)} className="text-gray-400 hover:text-red-300">Report</button>
          </div>
        </div>

        {isIncoming && profile.role === "student" && o?.role !== "student" && (
          <p className="mt-4 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">
            This message is from a {roleLabel(o?.role)} account. Only accept if you know this person or expect their message. You can decline, block or report at any time.
          </p>
        )}

        {actionError && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{actionError}</p>}

        <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto rounded-2xl border border-white/10 bg-[#111833] p-4">
          {messages.length === 0 && <p className="text-sm text-gray-400">No messages yet.</p>}
          {messages.map((m, i) => {
            const mine = m.sender_id === profile.id;
            return (
              <div key={m.id} className={mine ? "text-right" : "text-left"}>
                <div className={"inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-left text-sm " + (mine ? "bg-violet-500/30 text-white" : "bg-[#0b1020] text-gray-200")}>
                  {m.body}
                </div>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  {new Date(m.created_at).toLocaleString()}
                  {mine && i === lastMineIndex && m.read_at ? " - Seen" : ""}
                </p>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {isIncoming && (
          <div className="mt-4 flex gap-3">
            <button onClick={() => respond(current, true)} className="rounded-lg bg-green-500/20 px-5 py-2 text-sm font-semibold text-green-300 hover:bg-green-500/30">Accept</button>
            <button onClick={() => respond(current, false)} className="rounded-lg bg-red-500/20 px-5 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/30">Decline</button>
          </div>
        )}
        {isMineWaiting && (
          <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-300">
            Waiting for {nameOf(o)} to accept your request. You can send more messages after they accept.
          </p>
        )}
        {current.status === "accepted" && iBlocked && (
          <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-300">You blocked this member. Unblock to message again.</p>
        )}
        {current.status === "accepted" && !iBlocked && (
          <form onSubmit={send} className="mt-4 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Write a message..." className={input} />
            <button type="submit" disabled={sending} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
              Send
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Messages</h1>
          <p className="mt-1 text-sm text-gray-400">Private conversations. New contacts must accept your request first.</p>
        </div>
        <button onClick={() => { setShowNew(!showNew); setNewError(""); }} className="shrink-0 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          {showNew ? "Close" : "New message"}
        </button>
      </div>

      <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
        Safety: never share passwords, home addresses or private information. Block or report anyone who makes you uncomfortable.
      </p>

      {showNew && (
        <div className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          {!target && (
            <>
              <form onSubmit={searchMembers} className="flex gap-2">
                <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} placeholder="Search a member by name or username" className={input} />
                <button type="submit" disabled={searching} className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {searching ? "..." : "Search"}
                </button>
              </form>
              <div className="space-y-2">
                {results.map((p) => (
                  <button key={p.id} onClick={() => { setTarget(p); setNewError(""); }} className="block w-full rounded-lg border border-white/10 bg-[#0b1020] p-3 text-left hover:border-violet-400/50">
                    <span className="block text-sm font-medium text-white">{nameOf(p)}</span>
                    <span className="block text-xs text-gray-400">{roleLabel(p.role)}{p.username ? " - @" + p.username : ""}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {target && (
            <form onSubmit={startConversation} className="space-y-3">
              <p className="text-sm text-gray-300">
                To: <span className="font-medium text-white">{nameOf(target)}</span> ({roleLabel(target.role)}){" "}
                <button type="button" onClick={() => setTarget(null)} className="text-xs text-violet-300 hover:underline">change</button>
              </p>
              <textarea value={intro} onChange={(e) => setIntro(e.target.value)} rows={3} maxLength={300} placeholder="Write a short introduction (up to 300 characters)" className={input} />
              <p className="text-xs text-gray-500">They must accept before you can send more messages. {intro.length}/300</p>
              <button type="submit" disabled={starting} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
                {starting ? "Sending..." : "Send request"}
              </button>
            </form>
          )}
          {newError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{newError}</p>}
        </div>
      )}

      {loadError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{loadError}</p>}
      {loading && <p className="mt-6 text-gray-400">Loading...</p>}

      {!loading && !loadError && (
        <div className="mt-6 space-y-6">
          {incoming.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Requests for you</h2>
              <div className="mt-2 space-y-2">{incoming.map((c) => row(c, "wants to message you"))}</div>
            </div>
          )}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Conversations</h2>
            <div className="mt-2 space-y-2">
              {active.length === 0 && (
                <div className="rounded-2xl border border-white/10 bg-[#111833] p-6 text-center text-sm text-gray-400">
                  No conversations yet. Use New message to reach out.
                </div>
              )}
              {active.map((c) => row(c))}
            </div>
          </div>
          {sent.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Requests you sent</h2>
              <div className="mt-2 space-y-2">{sent.map((c) => row(c, "waiting for a reply"))}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}