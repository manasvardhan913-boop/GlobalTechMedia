"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

const statuses = ["submitted", "under_review", "shortlisted", "accepted", "rejected", "feedback_available"];
const niceStatus = (s: string) => s.replace(/_/g, " ");

type Person = { full_name: string | null; username: string | null } | null;

type Challenge = {
  id: string;
  company_id: string;
  title: string;
  description: string;
  required_tech: string[];
  difficulty: string;
  eligibility: string | null;
  max_team_size: number;
  deadline: string;
  evaluation_criteria: string;
  rewards: string | null;
  submission_instructions: string;
  companies: { name: string; slug: string; verified: boolean } | null;
};

type Registration = { challenge_id: string; user_id: string; team_name: string | null; profiles: Person };

type Submission = {
  id: string;
  challenge_id: string;
  user_id: string;
  description: string;
  demo_url: string | null;
  repo_url: string | null;
  status: string;
  feedback: string | null;
  profiles: Person;
};

function validUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function ChallengesPage() {
  const { profile } = useProfile();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [myCompany, setMyCompany] = useState<{ id: string; name: string; verified: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [search, setSearch] = useState("");
  const [diff, setDiff] = useState("");
  const [openOnly, setOpenOnly] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({
    title: "", description: "", tech: "", difficulty: "beginner", eligibility: "", team: "1",
    deadline: "", criteria: "", rewards: "", instructions: "",
  });
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const [teamName, setTeamName] = useState("");
  const [subFor, setSubFor] = useState<string | null>(null);
  const [subDesc, setSubDesc] = useState("");
  const [subDemo, setSubDemo] = useState("");
  const [subRepo, setSubRepo] = useState("");
  const [reviewFor, setReviewFor] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const supabase = createClient();
    setLoadError("");
    const [c, r, s, m] = await Promise.all([
      supabase
        .from("challenges")
        .select("id, company_id, title, description, required_tech, difficulty, eligibility, max_team_size, deadline, evaluation_criteria, rewards, submission_instructions, companies(name, slug, verified)")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("challenge_registrations")
        .select("challenge_id, user_id, team_name, profiles!challenge_registrations_user_id_fkey(full_name, username)"),
      supabase
        .from("challenge_submissions")
        .select("id, challenge_id, user_id, description, demo_url, repo_url, status, feedback, profiles!challenge_submissions_user_id_fkey(full_name, username)")
        .order("created_at", { ascending: true }),
      supabase.from("company_members").select("companies(id, name, verified)").eq("user_id", profile.id).maybeSingle(),
    ]);
    if (c.error) {
      setLoadError("Could not load challenges. Did you run the challenges SQL in Supabase? " + c.error.message);
    } else {
      setChallenges(c.data as unknown as Challenge[]);
    }
    setRegs((r.data ?? []) as unknown as Registration[]);
    const subRows = (s.data ?? []) as unknown as Submission[];
    setSubs(subRows);
    const d: Record<string, string> = {};
    subRows.forEach((x) => (d[x.id] = x.feedback ?? ""));
    setDrafts(d);
    const mc = (m.data as unknown as { companies: { id: string; name: string; verified: boolean } | null } | null)?.companies;
    setMyCompany(mc ?? null);
    setLoading(false);
  }, [profile.id]);

  useEffect(() => {
    load();
  }, [load]);

  function set(key: string, value: string) {
    setF((p) => ({ ...p, [key]: value }));
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    if (!myCompany) return;
    const title = f.title.trim();
    const description = f.description.trim();
    const tech = f.tech.split(",").map((x) => x.trim()).filter(Boolean);
    const team = Number(f.team);
    if (title.length < 5 || title.length > 120) return setFormError("Title must be 5 to 120 characters.");
    if (description.length < 30 || description.length > 4000) return setFormError("Problem description must be 30 to 4000 characters.");
    if (tech.length === 0) return setFormError("Add at least one required technology, separated by commas.");
    if (!Number.isInteger(team) || team < 1 || team > 10) return setFormError("Team size must be a number from 1 to 10.");
    if (!f.deadline) return setFormError("Please choose a submission deadline.");
    const deadline = new Date(f.deadline);
    if (deadline.getTime() < Date.now()) return setFormError("The deadline must be in the future.");
    if (f.criteria.trim().length < 10) return setFormError("Please explain how submissions will be evaluated (10+ characters).");
    if (f.instructions.trim().length < 10) return setFormError("Please add submission instructions (10+ characters).");

    setCreating(true);
    const supabase = createClient();
    const { error } = await supabase.from("challenges").insert({
      company_id: myCompany.id,
      posted_by: profile.id,
      title,
      description,
      required_tech: tech,
      difficulty: f.difficulty,
      eligibility: f.eligibility.trim() || null,
      max_team_size: team,
      deadline: deadline.toISOString(),
      evaluation_criteria: f.criteria.trim(),
      rewards: f.rewards.trim() || null,
      submission_instructions: f.instructions.trim(),
    });
    setCreating(false);
    if (error) return setFormError("Could not publish: " + error.message);
    setF({ title: "", description: "", tech: "", difficulty: "beginner", eligibility: "", team: "1", deadline: "", criteria: "", rewards: "", instructions: "" });
    setShowForm(false);
    await load();
  }

  async function register(ch: Challenge) {
    setActionError("");
    const supabase = createClient();
    const { error } = await supabase
      .from("challenge_registrations")
      .insert({ challenge_id: ch.id, user_id: profile.id, team_name: teamName.trim() || null });
    if (error) return setActionError("Could not register. The deadline may have passed. " + error.message);
    setTeamName("");
    await load();
  }

  async function unregister(ch: Challenge) {
    if (!window.confirm("Cancel your registration?")) return;
    const supabase = createClient();
    await supabase.from("challenge_registrations").delete().eq("challenge_id", ch.id).eq("user_id", profile.id);
    await load();
  }

  async function submit(e: React.FormEvent<HTMLFormElement>, ch: Challenge) {
    e.preventDefault();
    setActionError("");
    const d = subDesc.trim();
    const demo = subDemo.trim();
    const repo = subRepo.trim();
    if (d.length < 20 || d.length > 3000) return setActionError("Describe your solution in 20 to 3000 characters.");
    if (demo && !validUrl(demo)) return setActionError("Demo link must start with http:// or https://");
    if (repo && !validUrl(repo)) return setActionError("Repository link must start with http:// or https://");
    const supabase = createClient();
    const { error } = await supabase.from("challenge_submissions").insert({
      challenge_id: ch.id,
      user_id: profile.id,
      description: d,
      demo_url: demo || null,
      repo_url: repo || null,
    });
    if (error) return setActionError(error.code === "23505" ? "You already submitted." : "Could not submit: " + error.message);
    setSubFor(null);
    setSubDesc("");
    setSubDemo("");
    setSubRepo("");
    await load();
  }

  async function withdrawSubmission(id: string) {
    if (!window.confirm("Withdraw your submission? You can submit again before the deadline.")) return;
    const supabase = createClient();
    await supabase.from("challenge_submissions").delete().eq("id", id).eq("user_id", profile.id);
    await load();
  }

  async function review(id: string, status: string, feedback: string) {
    setActionError("");
    if (feedback.length > 2000) return setActionError("Feedback must be 2000 characters or fewer.");
    const supabase = createClient();
    const { data, error } = await supabase
      .from("challenge_submissions")
      .update({ status, feedback: feedback.trim() || null })
      .eq("id", id)
      .select("id");
    if (error || !data || data.length === 0) return setActionError(error?.message ?? "You are not allowed to change this.");
    await load();
  }

  async function removeChallenge(id: string) {
    if (!window.confirm("Delete this challenge and all its submissions?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("challenges").delete().eq("id", id);
    if (error) return setActionError("Could not delete: " + error.message);
    await load();
  }

  const now = Date.now();
  const term = search.trim().toLowerCase();
  const shown = challenges.filter((c) => {
    if (diff && c.difficulty !== diff) return false;
    if (openOnly && new Date(c.deadline).getTime() < now) return false;
    if (term) {
      const hay = (c.title + " " + c.description + " " + (c.companies?.name ?? "") + " " + c.required_tech.join(" ")).toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Company Challenges</h1>
          <p className="mt-1 text-sm text-gray-400">Real technology problems from verified companies.</p>
        </div>
        {myCompany?.verified && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="shrink-0 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            {showForm ? "Close" : "Post a challenge"}
          </button>
        )}
      </div>

      <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
        Taking part does not guarantee a job, a reward or a reply. Each company decides on its own and explains how it evaluates.
      </p>

      {myCompany && !myCompany.verified && (
        <p className="mt-4 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">
          {myCompany.name} is not verified yet. Only verified companies can post challenges.
        </p>
      )}
      {!myCompany && profile.role === "company" && (
        <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-300">
          To post challenges, first <Link href="/companies" className="text-violet-400 hover:underline">create your company page</Link> and get it verified.
        </p>
      )}

      {showForm && myCompany?.verified && (
        <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <p className="text-xs text-gray-400">Posting as {myCompany.name}. Only post real problems you will review.</p>
          <input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Challenge title" className={input} />
          <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={5} placeholder="Describe the problem" className={input} />
          <input value={f.tech} onChange={(e) => set("tech", e.target.value)} placeholder="Required technologies, separated by commas" className={input} />
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={f.difficulty} onChange={(e) => set("difficulty", e.target.value)} className={input}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <input type="number" min={1} max={10} value={f.team} onChange={(e) => set("team", e.target.value)} placeholder="Max team size" className={input} />
            <input type="datetime-local" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} className={input} />
          </div>
          <input value={f.eligibility} onChange={(e) => set("eligibility", e.target.value)} placeholder="Eligibility (optional)" className={input} />
          <textarea value={f.criteria} onChange={(e) => set("criteria", e.target.value)} rows={3} placeholder="How will submissions be evaluated?" className={input} />
          <input value={f.rewards} onChange={(e) => set("rewards", e.target.value)} placeholder="Rewards, only if confirmed (optional)" className={input} />
          <textarea value={f.instructions} onChange={(e) => set("instructions", e.target.value)} rows={3} placeholder="Submission instructions" className={input} />
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button type="submit" disabled={creating} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {creating ? "Publishing..." : "Publish challenge"}
          </button>
        </form>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} maxLength={100} placeholder="Search challenges, technologies, companies..." className={input} />
        <select value={diff} onChange={(e) => setDiff(e.target.value)} className={input}>
          <option value="">All difficulty levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-gray-300">
        <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Still open
      </label>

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
            No challenges found. They appear here when verified companies post them.
          </div>
        )}
        {shown.map((c) => {
          const isOwner = myCompany?.id === c.company_id;
          const closed = new Date(c.deadline).getTime() < now;
          const myReg = regs.find((r) => r.challenge_id === c.id && r.user_id === profile.id);
          const mySub = subs.find((s) => s.challenge_id === c.id && s.user_id === profile.id);
          const chRegs = regs.filter((r) => r.challenge_id === c.id);
          const chSubs = subs.filter((s) => s.challenge_id === c.id);
          return (
            <article key={c.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">{c.difficulty}</span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-gray-400">Team up to {c.max_team_size}</span>
                {c.companies?.verified && (
                  <span className="rounded-full border border-green-400/30 bg-green-400/10 px-2 py-0.5 text-green-300">Verified company</span>
                )}
              </div>
              <h2 className="mt-3 text-lg font-semibold text-white">{c.title}</h2>
              <p className="mt-1 text-sm text-gray-400">
                {c.companies ? <Link href={"/companies/" + c.companies.slug} className="text-blue-300 hover:underline">{c.companies.name}</Link> : "Company"}
                {" - deadline "}{new Date(c.deadline).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}{closed ? " (closed)" : ""}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm text-gray-300">{c.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {c.required_tech.map((t) => (
                  <span key={t} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{t}</span>
                ))}
              </div>
              <div className="mt-3 space-y-1 text-sm text-gray-400">
                {c.eligibility && <p>Eligibility: {c.eligibility}</p>}
                <p className="whitespace-pre-wrap">How it is evaluated: {c.evaluation_criteria}</p>
                {c.rewards && <p>Rewards: {c.rewards}</p>}
                <p className="whitespace-pre-wrap">How to submit: {c.submission_instructions}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                {!isOwner && !myReg && !closed && (
                  <>
                    <input
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      maxLength={80}
                      placeholder="Team name (optional)"
                      className="rounded-lg border border-white/10 bg-[#0b1020] px-3 py-1.5 text-white outline-none focus:border-violet-400"
                    />
                    <button onClick={() => register(c)} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-1.5 font-semibold text-white">
                      Register
                    </button>
                  </>
                )}
                {!isOwner && !myReg && closed && <span className="text-gray-500">Registration closed</span>}
                {myReg && !mySub && (
                  <>
                    <span className="text-green-300">Registered{myReg.team_name ? " as " + myReg.team_name : ""}</span>
                    {!closed && (
                      <button onClick={() => { setSubFor(subFor === c.id ? null : c.id); setActionError(""); }} className="rounded-lg bg-violet-500 px-4 py-1.5 font-semibold text-white">
                        Submit solution
                      </button>
                    )}
                    <button onClick={() => unregister(c)} className="text-red-300 hover:text-red-200">Cancel registration</button>
                  </>
                )}
                {isOwner && (
                  <>
                    <span className="text-gray-400">{chRegs.length} registered</span>
                    <button onClick={() => setReviewFor(reviewFor === c.id ? null : c.id)} className="text-violet-300 hover:text-violet-200">
                      Submissions ({chSubs.length})
                    </button>
                    <button onClick={() => removeChallenge(c.id)} className="ml-auto text-red-300 hover:text-red-200">Delete</button>
                  </>
                )}
              </div>

              {mySub && (
                <div className="mt-4 rounded-lg bg-[#0b1020] p-3 text-sm">
                  <p className="text-gray-300">
                    Your submission status: <span className="font-medium text-white">{niceStatus(mySub.status)}</span>
                  </p>
                  {mySub.feedback && <p className="mt-2 whitespace-pre-wrap text-blue-200">Company feedback: {mySub.feedback}</p>}
                  {mySub.status === "submitted" && (
                    <button onClick={() => withdrawSubmission(mySub.id)} className="mt-2 text-red-300 hover:text-red-200">Withdraw submission</button>
                  )}
                </div>
              )}

              {subFor === c.id && (
                <form onSubmit={(e) => submit(e, c)} className="mt-4 space-y-3 border-t border-white/10 pt-4">
                  <textarea value={subDesc} onChange={(e) => setSubDesc(e.target.value)} rows={4} placeholder="Describe your solution and how it works" className={input} />
                  <input value={subDemo} onChange={(e) => setSubDemo(e.target.value)} placeholder="Demo link (optional)" className={input} />
                  <input value={subRepo} onChange={(e) => setSubRepo(e.target.value)} placeholder="Repository link (optional)" className={input} />
                  <button type="submit" className="rounded-lg bg-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90">Send submission</button>
                </form>
              )}

              {isOwner && reviewFor === c.id && (
                <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                  {chSubs.length === 0 && <p className="text-sm text-gray-400">No submissions yet.</p>}
                  {chSubs.map((s) => (
                    <div key={s.id} className="rounded-lg bg-[#0b1020] p-3">
                      <p className="text-sm font-medium text-white">{s.profiles?.full_name || s.profiles?.username || "Participant"}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-300">{s.description}</p>
                      <div className="mt-1 space-y-1 text-xs">
                        {s.demo_url && <p>Demo: <a href={s.demo_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-blue-300 hover:underline">{s.demo_url}</a></p>}
                        {s.repo_url && <p>Repository: <a href={s.repo_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-blue-300 hover:underline">{s.repo_url}</a></p>}
                      </div>
                      <select
                        value={s.status}
                        onChange={(e) => review(s.id, e.target.value, drafts[s.id] ?? "")}
                        className="mt-2 rounded-lg border border-white/10 bg-[#111833] px-3 py-1.5 text-sm text-white"
                      >
                        {statuses.map((st) => <option key={st} value={st}>{niceStatus(st)}</option>)}
                      </select>
                      <textarea
                        value={drafts[s.id] ?? ""}
                        onChange={(e) => setDrafts((p) => ({ ...p, [s.id]: e.target.value }))}
                        rows={2}
                        placeholder="Feedback for the participant (optional)"
                        className={"mt-2 " + input}
                      />
                      <button onClick={() => review(s.id, s.status === "submitted" ? "feedback_available" : s.status, drafts[s.id] ?? "")} className="mt-2 rounded-lg border border-white/20 px-3 py-1 text-sm text-gray-200 hover:bg-white/5">
                        Save feedback
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}