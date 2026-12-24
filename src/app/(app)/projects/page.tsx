"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { projectTypes, projectStatuses, labelFor, isValidUrl } from "@/lib/projects";
import { youtubeId, validateImages, uploadProjectImages, MAX_PROJECT_IMAGES } from "@/lib/media";

type ProjectRow = {
  id: string;
  title: string;
  description: string;
  tech_stack: string[];
  project_type: string;
  status: string;
  looking_for_collaborators: boolean;
  created_at: string;
  image_urls?: string[] | null;
  demo_video_url?: string | null;
  profiles: { full_name: string | null; username: string | null } | null;
};

const BASE =
  "id, title, description, tech_stack, project_type, status, looking_for_collaborators, created_at, profiles!projects_owner_id_fkey(full_name, username)";
const MEDIA = BASE.replace("created_at,", "created_at, image_urls, demo_video_url,");

export default function ProjectsPage() {
  const { profile } = useProfile();
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [mediaEnabled, setMediaEnabled] = useState(false);
  const [mediaProblem, setMediaProblem] = useState("");
  const [search, setSearch] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("software");
  const [status, setStatus] = useState("in_progress");
  const [stack, setStack] = useState("");
  const [github, setGithub] = useState("");
  const [live, setLive] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [looking, setLooking] = useState(false);
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    setLoadError("");
    let res: { data: unknown; error: { message: string } | null } = await supabase
      .from("projects")
      .select(MEDIA)
      .order("created_at", { ascending: false })
      .limit(100);
    if (res.error) {
      setMediaProblem(res.error.message);
      res = await supabase.from("projects").select(BASE).order("created_at", { ascending: false }).limit(100);
      setMediaEnabled(false);
    } else {
      setMediaEnabled(true);
    }
    if (res.error) {
      setLoadError("Could not load projects. Did you run the project SQL in Supabase? " + res.error.message);
    } else {
      setProjects((res.data ?? []) as ProjectRow[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    setFormError("");
    if (picked.length === 0) return;
    const next = [...files, ...picked];
    const bad = validateImages(next);
    if (bad) return setFormError(bad);
    previews.forEach((u) => URL.revokeObjectURL(u));
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  }

  function removeFile(i: number) {
    const next = files.filter((_, idx) => idx !== i);
    previews.forEach((u) => URL.revokeObjectURL(u));
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    const t = title.trim();
    const d = description.trim();
    const techs = stack.split(",").map((s) => s.trim()).filter(Boolean);
    const g = github.trim();
    const l = live.trim();
    const v = videoUrl.trim();

    if (t.length < 5 || t.length > 100) return setFormError("Title must be 5 to 100 characters.");
    if (d.length < 20 || d.length > 3000) return setFormError("Description must be 20 to 3000 characters.");
    if (techs.length === 0) return setFormError("Add at least one technology, separated by commas.");
    if (techs.length > 10) return setFormError("Please list at most 10 technologies.");
    if (techs.some((x) => x.length > 30)) return setFormError("Each technology name must be 30 characters or fewer.");
    if (g && !isValidUrl(g)) return setFormError("GitHub link must start with http:// or https://");
    if (l && !isValidUrl(l)) return setFormError("Live link must start with http:// or https://");
    if (note.length > 500) return setFormError("Collaboration note must be 500 characters or fewer.");
    let videoCanonical: string | null = null;
    if (mediaEnabled && v) {
      const id = youtubeId(v);
      if (!id) return setFormError("Demo video links must be YouTube links, for example https://www.youtube.com/watch?v=...");
      videoCanonical = "https://www.youtube.com/watch?v=" + id;
    }

    setCreating(true);
    const supabase = createClient();
    let imageUrls: string[] = [];
    let paths: string[] = [];
    if (mediaEnabled && files.length > 0) {
      const up = await uploadProjectImages(files, profile.id);
      if (up.error) {
        setCreating(false);
        return setFormError("Photo upload failed: " + up.error);
      }
      imageUrls = up.urls;
      paths = up.paths;
    }

    const row: Record<string, unknown> = {
      owner_id: profile.id,
      title: t,
      description: d,
      project_type: type,
      status,
      tech_stack: techs,
      github_url: g || null,
      live_url: l || null,
      looking_for_collaborators: looking,
      collaboration_note: looking && note.trim() ? note.trim() : null,
    };
    if (mediaEnabled) {
      row.image_urls = imageUrls;
      row.demo_video_url = videoCanonical;
    }
    const { data, error } = await supabase.from("projects").insert(row).select("id").single();
    setCreating(false);
    if (error || !data) {
      if (paths.length > 0) await supabase.storage.from("post-images").remove(paths);
      setFormError(error?.message ?? "Could not create the project.");
      return;
    }
    router.push("/projects/" + data.id);
  }

  const term = search.trim().toLowerCase();
  const shown = projects.filter((p) => {
    if (onlyOpen && !p.looking_for_collaborators) return false;
    if (!term) return true;
    return (
      p.title.toLowerCase().includes(term) ||
      p.description.toLowerCase().includes(term) ||
      p.tech_stack.some((s) => s.toLowerCase().includes(term))
    );
  });

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Projects</h1>
          <p className="mt-1 text-sm text-gray-400">Showcase what you build and find teammates.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="shrink-0 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          {showForm ? "Close" : "New project"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          {!mediaEnabled && profile.role === "admin" && (<p className="rounded-lg bg-yellow-500/10 px-3 py-2 text-xs text-yellow-200">Photo and video boxes are off. Reason: {mediaProblem || "unknown"}</p>)}
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Project title" className={input} />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="What does it do, what problem does it solve, and what have you built so far?"
            className={input}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={type} onChange={(e) => setType(e.target.value)} className={input}>
              {projectTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
              {projectStatuses.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <input value={stack} onChange={(e) => setStack(e.target.value)} placeholder="Technology stack, separated by commas (for example: Python, React, PostgreSQL)" className={input} />
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={github} onChange={(e) => setGithub(e.target.value)} placeholder="GitHub link (optional)" className={input} />
            <input value={live} onChange={(e) => setLive(e.target.value)} placeholder="Live project link (optional)" className={input} />
          </div>

          {mediaEnabled && (
            <>
              <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="YouTube demo video link (optional)" className={input} />
              <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFiles} className="hidden" />
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5">
                  Add photos ({files.length} of {MAX_PROJECT_IMAGES})
                </button>
                <span className="text-xs text-gray-500">JPG, PNG or WebP, up to 5 MB each. Only upload photos you own or have permission to use. They are visible to anyone with the link.</span>
              </div>
              {previews.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {previews.map((u, i) => (
                    <div key={u} className="relative">
                      <img src={u} alt={"Selected photo " + (i + 1)} className="h-24 w-24 rounded-lg object-cover" />
                      <button type="button" onClick={() => removeFile(i)} className="absolute right-1 top-1 rounded-full bg-black/60 px-1.5 text-xs text-white">x</button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input type="checkbox" checked={looking} onChange={(e) => setLooking(e.target.checked)} />
            I am looking for teammates
          </label>
          {looking && (
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Who are you looking for? (skills, time commitment...)" className={input} />
          )}
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {creating ? "Publishing..." : "Publish project"}
          </button>
        </form>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          maxLength={100}
          placeholder="Search by title, description or technology..."
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111833] px-3 py-2 text-white outline-none focus:border-violet-400"
        />
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />
          Looking for teammates
        </label>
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
        {!loading && !loadError && shown.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            {term || onlyOpen ? "No projects match your search." : "No projects yet. Publish the first one."}
          </div>
        )}
        {shown.map((p) => (
          <div key={p.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
            {p.image_urls && p.image_urls.length > 0 && (
              <Link href={"/projects/" + p.id} className="relative mb-3 block">
                <img src={p.image_urls[0]} alt="" loading="lazy" className="h-44 w-full rounded-lg object-cover" />
                {p.image_urls.length > 1 && (
                  <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{p.image_urls.length} photos</span>
                )}
              </Link>
            )}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">{labelFor(projectTypes, p.project_type)}</span>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-gray-400">{labelFor(projectStatuses, p.status)}</span>
              {p.looking_for_collaborators && (
                <span className="rounded-full border border-green-400/30 bg-green-400/10 px-2 py-0.5 text-green-300">Looking for teammates</span>
              )}
              {p.demo_video_url && (
                <span className="rounded-full border border-blue-400/30 bg-blue-400/10 px-2 py-0.5 text-blue-300">Demo video</span>
              )}
            </div>
            <Link href={"/projects/" + p.id} className="mt-3 block text-lg font-semibold text-white hover:underline">{p.title}</Link>
            <p className="mt-1 text-xs text-gray-400">
              by {p.profiles?.full_name || p.profiles?.username || "Member"} - {new Date(p.created_at).toLocaleDateString()}
            </p>
            <p className="mt-3 line-clamp-3 text-sm text-gray-300">{p.description}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.tech_stack.map((s) => (
                <span key={s} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{s}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}