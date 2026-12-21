"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import Avatar from "@/components/Avatar";

type Mentor = {
  user_id: string;
  headline: string;
  expertise: string[];
  experience: string | null;
  availability: string | null;
  accepting: boolean;
  profiles: { full_name: string | null; username: string | null; avatar_url: string | null } | null;
};

export default function MentorPage() {
  const params = useParams();
  const id = String(params.id);
  const { profile } = useProfile();
  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      setStatus("missing");
      return;
    }
    const supabase = createClient();
    const { data, error } = await supabase
      .from("mentor_profiles")
      .select("user_id, headline, expertise, experience, availability, accepting, profiles!mentor_profiles_user_id_fkey(full_name, username, avatar_url)")
      .eq("user_id", id)
      .maybeSingle();
    if (error) {
      setError(error.message);
      setStatus("error");
      return;
    }
    if (!data) {
      setStatus("missing");
      return;
    }
    const p = await supabase
      .from("mentorship_requests")
      .select("id")
      .eq("student_id", profile.id)
      .eq("mentor_id", id)
      .eq("status", "pending")
      .maybeSingle();
    setPending(Boolean(p.data));
    setMentor(data as unknown as Mentor);
    setStatus("ready");
  }, [id, profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    const t = topic.trim();
    const m = message.trim();
    if (t.length < 3 || t.length > 100) return setFormError("The topic must be 3 to 100 characters.");
    if (m.length < 10 || m.length > 500) return setFormError("Your message must be 10 to 500 characters.");
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("request_mentorship", { p_mentor: id, p_topic: t, p_message: m });
    setSending(false);
    if (error) return setFormError(error.message);
    setSent(true);
    setTopic("");
    setMessage("");
    await load();
  }

  async function report() {
    const answer = window.prompt("Why are you reporting this mentor?\nType a number:\n1 = Spam\n2 = Misleading or false\n3 = Harassment\n4 = Inappropriate\n5 = Other");
    if (answer === null) return;
    const reasons: Record<string, string> = { "1": "spam", "2": "misleading", "3": "harassment", "4": "inappropriate", "5": "other" };
    const reason = reasons[answer.trim()];
    if (!reason) return window.alert("Please type a number from 1 to 5.");
    const supabase = createClient();
    const { error } = await supabase.from("reports").insert({ reporter_id: profile.id, target_type: "user", target_id: id, reason });
    if (error) return window.alert(error.code === "23505" ? "You already reported this member." : "Could not send the report: " + error.message);
    window.alert("Thank you. Your report was sent to the moderators.");
  }

  if (status === "loading") return <div className="skeleton h-48 rounded-2xl" />;
  if (status === "error") return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load this mentor: {error}</p>;
  if (status === "missing" || !mentor) {
    return (
      <div>
        <p className="text-gray-300">This mentor profile does not exist.</p>
        <Link href="/mentors" className="mt-3 inline-block text-violet-400 hover:underline">Back to mentors</Link>
      </div>
    );
  }

  const name = mentor.profiles?.full_name || mentor.profiles?.username || "Mentor";
  const isMe = mentor.user_id === profile.id;
  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <Link href="/mentors" className="text-sm text-gray-400 hover:text-white">&larr; All mentors</Link>

      <div className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar url={mentor.profiles?.avatar_url} name={name} size={72} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">{name}</h1>
            <p className="text-sm text-gray-300">{mentor.headline}</p>
            <span className={"mt-1 inline-block rounded-full px-2 py-0.5 text-xs " + (mentor.accepting ? "bg-green-500/15 text-green-300" : "bg-white/10 text-gray-400")}>
              {mentor.accepting ? "Accepting requests" : "Not accepting right now"}
            </span>
          </div>
          <Link href={"/members/" + mentor.user_id} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5">View profile</Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {mentor.expertise.map((x) => (
            <span key={x} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{x}</span>
          ))}
        </div>
        {mentor.experience && (
          <div className="mt-4">
            <h2 className="text-sm font-semibold text-white">Experience</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm text-gray-300">{mentor.experience}</p>
          </div>
        )}
        {mentor.availability && (
          <div className="mt-4">
            <h2 className="text-sm font-semibold text-white">Availability</h2>
            <p className="mt-1 text-sm text-gray-300">{mentor.availability}</p>
          </div>
        )}
        <p className="mt-4 text-xs text-gray-500">This profile was written by the mentor. GlobalTechMedia does not verify it.</p>
        {!isMe && (
          <button onClick={report} className="mt-2 text-xs text-gray-500 hover:text-red-300">Report this mentor</button>
        )}
      </div>

      {isMe ? (
        <p className="mt-4 text-sm text-gray-300">
          This is your mentor profile. <Link href="/mentorship" className="text-[#1877f2] hover:underline">Edit it or answer requests</Link>
        </p>
      ) : pending || sent ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-5 text-sm text-gray-300">
          {sent ? "Your request was sent. " : "You already have a pending request with this mentor. "}
          <Link href="/mentorship" className="text-[#1877f2] hover:underline">See your requests</Link>
        </div>
      ) : mentor.accepting ? (
        <form onSubmit={submit} className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <h2 className="font-semibold text-blue-300">Ask {name} for mentorship</h2>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={100} placeholder="What do you want help with? (for example: my first Python project)" className={input} />
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={500} placeholder="Introduce yourself and explain what you hope to learn." className={input} />
          <p className="text-xs text-gray-500">{message.length}/500. Do not include passwords, your address or other private details. You can send up to 5 requests a day.</p>
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button type="submit" disabled={sending} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {sending ? "Sending..." : "Send request"}
          </button>
        </form>
      ) : (
        <p className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-5 text-sm text-gray-400">This mentor is not accepting new requests right now.</p>
      )}
    </div>
  );
}