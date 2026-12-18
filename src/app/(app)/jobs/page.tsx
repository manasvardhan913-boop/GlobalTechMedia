"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

const categories = [
  { value: "ai_engineer", label: "AI Engineer" },
  { value: "ml_engineer", label: "Machine Learning Engineer" },
  { value: "software_developer", label: "Software Developer" },
  { value: "frontend", label: "Frontend Developer" },
  { value: "backend", label: "Backend Developer" },
  { value: "full_stack", label: "Full Stack Developer" },
  { value: "data_scientist", label: "Data Scientist" },
  { value: "cybersecurity", label: "Cybersecurity" },
  { value: "cloud_engineer", label: "Cloud Engineer" },
  { value: "robotics", label: "Robotics Engineer" },
  { value: "research_intern", label: "Research Intern" },
  { value: "other", label: "Other technology position" },
];
const levels = [
  { value: "internship", label: "Internship" },
  { value: "entry", label: "Entry level" },
  { value: "mid", label: "Mid level" },
  { value: "senior", label: "Senior" },
];
const statuses = ["submitted", "under_review", "shortlisted", "accepted", "rejected"];

const labelOf = (list: { value: string; label: string }[], v: string) => list.find((x) => x.value === v)?.label ?? v;
const niceStatus = (s: string) => s.replace("_", " ");

type Application = {
  id: string;
  job_id: string;
  user_id: string;
  note: string;
  status: string;
  profiles: { full_name: string | null; username: string | null } | null;
};

type Job = {
  id: string;
  company_id: string;
  title: string;
  description: string;
  category: string;
  experience_level: string;
  education: string | null;
  location: string | null;
  work_mode: string;
  salary_range: string | null;
  deadline: string | null;
  application_link: string | null;
  required_skills: string[];
  created_at: string;
  companies: { name: string; slug: string; verified: boolean } | null;
  job_saves: { user_id: string }[];
};

function validUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function JobsPage() {
  const { profile } = useProfile();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [myCompany, setMyCompany] = useState<{ id: string; name: string; verified: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("");
  const [mode, setMode] = useState("");
  const [openOnly, setOpenOnly] = useState(true);
  const [savedOnly, setSavedOnly] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({
    title: "", description: "", category: "software_developer", level: "internship", education: "",
    location: "", mode: "remote", salary: "", deadline: "", link: "", skills: "",
  });
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const [applyFor, setApplyFor] = useState<string | null>(null);
  const [applyNote, setApplyNote] = useState("");
  const [showApplicants, setShowApplicants] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    setLoadError("");
    const [j, a, m] = await Promise.all([
      supabase
        .from("jobs")
        .select(
          "id, company_id, title, description, category, experience_level, education, location, work_mode, salary_range, deadline, application_link, required_skills, created_at, companies(name, slug, verified), job_saves(user_id)"
        )
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("job_applications")
        .select("id, job_id, user_id, note, status, profiles!job_applications_user_id_fkey(full_name, username)")
        .order("created_at", { ascending: true }),
      supabase.from("company_members").select("companies(id, name, verified)").eq("user_id", profile.id).maybeSingle(),
    ]);
    if (j.error) {
      setLoadError("Could not load jobs. Did you run the jobs SQL in Supabase? " + j.error.message);
    } else {
      setJobs(j.data as unknown as Job[]);
    }
    setApps((a.data ?? []) as unknown as Application[]);
    const c = (m.data as unknown as { companies: { id: string; name: string; verified: boolean } | null } | null)?.companies;
    setMyCompany(c ?? null);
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
    const skills = f.skills.split(",").map((s) => s.trim()).filter(Boolean);
    if (title.length < 5 || title.length > 120) return setFormError("Title must be 5 to 120 characters.");
    if (description.length < 20 || description.length > 4000) return setFormError("Description must be 20 to 4000 characters.");
    if (skills.length === 0) return setFormError("Add at least one required skill, separated by commas.");
    if (skills.length > 15) return setFormError("Please list at most 15 skills.");
    if (f.mode !== "remote" && !f.location.trim()) return setFormError("Please add a location for onsite or hybrid jobs.");
    if (!f.link.trim()) return setFormError("Add an application link, or keep it for the internal Apply button only by writing your company website.");
    if (!validUrl(f.link.trim())) return setFormError("Application link must start with http:// or https://");

    setCreating(true);
    const supabase = createClient();
    const { error } = await supabase.from("jobs").insert({
      company_id: myCompany.id,
      posted_by: profile.id,
      title,
      description,
      category: f.category,
      experience_level: f.level,
      education: f.education.trim() || null,
      location: f.location.trim() || null,
      work_mode: f.mode,
      salary_range: f.salary.trim() || null,
      deadline: f.deadline ? new Date(f.deadline).toISOString() : null,
      application_link: f.link.trim(),
      required_skills: skills,
    });
    setCreating(false);
    if (error) return setFormError("Could not publish: " + error.message);
    setF({ title: "", description: "", category: "software_developer", level: "internship", education: "", location: "", mode: "remote", salary: "", deadline: "", link: "", skills: "" });
    setShowForm(false);
    await load();
  }

  async function toggleSave(job: Job) {
    const supabase = createClient();
    const saved = job.job_saves.some((s) => s.user_id === profile.id);
    if (saved) await supabase.from("job_saves").delete().eq("job_id", job.id).eq("user_id", profile.id);
    else await supabase.from("job_saves").insert({ job_id: job.id, user_id: profile.id });
    await load();
  }

  async function submitApplication(e: React.FormEvent<HTMLFormElement>, jobId: string) {
    e.preventDefault();
    setActionError("");
    const note = applyNote.trim();
    if (note.length < 10 || note.length > 1000) return setActionError("Please write 10 to 1000 characters about why you are a good fit.");
    const supabase = createClient();
    const { error } = await supabase.from("job_applications").insert({ job_id: jobId, user_id: profile.id, note });
    if (error) return setActionError(error.code === "23505" ? "You already applied." : "Could not apply: " + error.message);
    setApplyFor(null);
    setApplyNote("");
    await load();
  }

  async function withdraw(appId: string) {
    if (!window.confirm("Withdraw your application?")) return;
    const supabase = createClient();
    await supabase.from("job_applications").delete().eq("id", appId).eq("user_id", profile.id);
    await load();
  }

  async function changeStatus(appId: string, status: string) {
    setActionError("");
    const supabase = createClient();
    const { data, error } = await supabase.from("job_applications").update({ status }).eq("id", appId).select("id");
    if (error || !data || data.length === 0) return setActionError(error?.message ?? "You are not allowed to change this.");
    await load();
  }

  async function removeJob(id: string) {
    if (!window.confirm("Delete this job listing?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("jobs").delete().eq("id", id);
    if (error) return setActionError("Could not delete: " + error.message);
    await load();
  }

  const now = Date.now();
  const term = search.trim().toLowerCase();
  const shown = jobs.filter((j) => {
    if (cat && j.category !== cat) return false;
    if (mode && j.work_mode !== mode) return false;
    if (openOnly && j.deadline && new Date(j.deadline).getTime() < now) return false;
    if (savedOnly && !j.job_saves.some((s) => s.user_id === profile.id)) return false;
    if (term) {
      const hay = (j.title + " " + j.description + " " + (j.companies?.name ?? "") + " " + j.required_skills.join(" ")).toLowerCase();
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
          <h1 className="text-3xl font-bold">Jobs &amp; Internships</h1>
          <p className="mt-1 text-sm text-gray-400">Technology careers from verified companies.</p>
        </div>
        {myCompany?.verified && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="shrink-0 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            {showForm ? "Close" : "Post a job"}
          </button>
        )}
      </div>

      {myCompany && !myCompany.verified && (
        <p className="mt-4 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-200">
          {myCompany.name} is not verified yet. Only verified companies can post jobs and internships.
        </p>
      )}
      {!myCompany && profile.role === "company" && (
        <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-300">
          To post jobs, first <Link href="/companies" className="text-violet-400 hover:underline">create your company page</Link> and get it verified.
        </p>
      )}

      {showForm && myCompany?.verified && (
        <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <p className="text-xs text-gray-400">Posting as {myCompany.name}. Only post real openings.</p>
          <input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Job title" className={input} />
          <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={5} placeholder="Describe the role" className={input} />
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={f.category} onChange={(e) => set("category", e.target.value)} className={input}>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <select value={f.level} onChange={(e) => set("level", e.target.value)} className={input}>
              {levels.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <select value={f.mode} onChange={(e) => set("mode", e.target.value)} className={input}>
              <option value="remote">Remote</option>
              <option value="onsite">Onsite</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          {f.mode !== "remote" && <input value={f.location} onChange={(e) => set("location", e.target.value)} placeholder="Location" className={input} />}
          <input value={f.skills} onChange={(e) => set("skills", e.target.value)} placeholder="Required skills, separated by commas" className={input} />
          <input value={f.education} onChange={(e) => set("education", e.target.value)} placeholder="Education requirements (optional)" className={input} />
          <input value={f.salary} onChange={(e) => set("salary", e.target.value)} placeholder="Salary range, only if you want to show it (optional)" className={input} />
          <label className="block text-xs text-gray-400">Application deadline (optional)
            <input type="datetime-local" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} className={input} />
          </label>
          <input value={f.link} onChange={(e) => set("link", e.target.value)} placeholder="Application link (https://...)" className={input} />
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button type="submit" disabled={creating} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {creating ? "Publishing..." : "Publish job"}
          </button>
        </form>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} maxLength={100} placeholder="Search jobs, skills, companies..." className={input} />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={input}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select value={mode} onChange={(e) => setMode(e.target.value)} className={input}>
          <option value="">Remote or onsite</option>
          <option value="remote">Remote</option>
          <option value="onsite">Onsite</option>
          <option value="hybrid">Hybrid</option>
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-300">
        <label className="flex items-center gap-2"><input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Still open</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={savedOnly} onChange={(e) => setSavedOnly(e.target.checked)} /> Saved jobs</label>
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
            No jobs found. Listings appear here when verified companies post them.
          </div>
        )}
        {shown.map((j) => {
          const saved = j.job_saves.some((s) => s.user_id === profile.id);
          const isOwner = myCompany?.id === j.company_id;
          const mine = apps.find((a) => a.job_id === j.id && a.user_id === profile.id);
          const jobApps = apps.filter((a) => a.job_id === j.id);
          const closed = j.deadline ? new Date(j.deadline).getTime() < now : false;
          return (
            <article key={j.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">{labelOf(categories, j.category)}</span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-gray-400">{labelOf(levels, j.experience_level)}</span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-gray-400">{j.work_mode}</span>
                {j.companies?.verified && (
                  <span className="rounded-full border border-green-400/30 bg-green-400/10 px-2 py-0.5 text-green-300">Verified company</span>
                )}
              </div>
              <h2 className="mt-3 text-lg font-semibold text-white">{j.title}</h2>
              <p className="mt-1 text-sm text-gray-400">
                {j.companies ? (
                  <Link href={"/companies/" + j.companies.slug} className="text-blue-300 hover:underline">{j.companies.name}</Link>
                ) : "Company"}
                {j.location ? " - " + j.location : ""}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm text-gray-300">{j.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {j.required_skills.map((s) => (
                  <span key={s} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{s}</span>
                ))}
              </div>
              <div className="mt-3 space-y-1 text-sm text-gray-400">
                {j.education && <p>Education: {j.education}</p>}
                {j.salary_range && <p>Salary: {j.salary_range}</p>}
                {j.deadline && <p>Apply by: {new Date(j.deadline).toLocaleDateString()}{closed ? " (closed)" : ""}</p>}
                {j.application_link && (
                  <p>
                    Company application link:{" "}
                    <a href={j.application_link} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-blue-300 hover:underline">{j.application_link}</a>
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                {!isOwner && !mine && (
                  <button
                    onClick={() => { setApplyFor(applyFor === j.id ? null : j.id); setApplyNote(""); setActionError(""); }}
                    disabled={closed}
                    className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-1.5 font-semibold text-white disabled:opacity-40"
                  >
                    {closed ? "Closed" : "Apply here"}
                  </button>
                )}
                {mine && (
                  <span className="text-gray-300">
                    Your application: <span className="font-medium text-white">{niceStatus(mine.status)}</span>
                    {mine.status === "submitted" && (
                      <button onClick={() => withdraw(mine.id)} className="ml-3 text-red-300 hover:text-red-200">Withdraw</button>
                    )}
                  </span>
                )}
                <button onClick={() => toggleSave(j)} className={saved ? "text-blue-300" : "text-gray-400 hover:text-white"}>
                  {saved ? "Saved" : "Save"}
                </button>
                {isOwner && (
                  <>
                    <button onClick={() => setShowApplicants(showApplicants === j.id ? null : j.id)} className="text-violet-300 hover:text-violet-200">
                      Applicants ({jobApps.length})
                    </button>
                    <button onClick={() => removeJob(j.id)} className="ml-auto text-red-300 hover:text-red-200">Delete</button>
                  </>
                )}
              </div>

              {applyFor === j.id && (
                <form onSubmit={(e) => submitApplication(e, j.id)} className="mt-4 space-y-3 border-t border-white/10 pt-4">
                  <textarea value={applyNote} onChange={(e) => setApplyNote(e.target.value)} rows={3} placeholder="Why are you a good fit? Mention relevant projects or skills." className={input} />
                  <button type="submit" className="rounded-lg bg-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90">Send application</button>
                </form>
              )}

              {isOwner && showApplicants === j.id && (
                <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                  {jobApps.length === 0 && <p className="text-sm text-gray-400">No applications yet.</p>}
                  {jobApps.map((a) => (
                    <div key={a.id} className="rounded-lg bg-[#0b1020] p-3">
                      <p className="text-sm font-medium text-white">{a.profiles?.full_name || a.profiles?.username || "Applicant"}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-300">{a.note}</p>
                      <select value={a.status} onChange={(e) => changeStatus(a.id, e.target.value)} className="mt-2 rounded-lg border border-white/10 bg-[#111833] px-3 py-1.5 text-sm text-white">
                        {statuses.map((s) => <option key={s} value={s}>{niceStatus(s)}</option>)}
                      </select>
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