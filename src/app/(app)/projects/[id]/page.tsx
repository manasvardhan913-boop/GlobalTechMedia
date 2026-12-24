"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";
import { projectTypes, projectStatuses, labelFor } from "@/lib/projects";
import ProjectMedia from "@/components/ProjectMedia";

type Person = { full_name: string | null; username: string | null } | null;

type Project = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  project_type: string;
  status: string;
  tech_stack: string[];
  github_url: string | null;
  live_url: string | null;
  looking_for_collaborators: boolean;
  collaboration_note: string | null;
  created_at: string;
  profiles: Person;
};

type Member = { user_id: string; profiles: Person };
type Request = { id: string; user_id: string; message: string; status: string; created_at: string; profiles: Person };

const nameOf = (p: Person) => p?.full_name || p?.username || "Member";

export default function ProjectPage() {
  const params = useParams();
  const id = String(params.id);
  const router = useRouter();
  const { profile } = useProfile();

  const [project, setProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [errorText, setErrorText] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      setStatus("missing");
      return;
    }
    const { data: p, error } = await supabase
      .from("projects")
      .select(
        "id, owner_id, title, description, project_type, status, tech_stack, github_url, live_url, looking_for_collaborators, collaboration_note, created_at, profiles!projects_owner_id_fkey(full_name, username)"
      )
      .eq("id", id)
      .maybeSingle();
    if (error) {
      setErrorText(error.message);
      setStatus("error");
      return;
    }
    if (!p) {
      setStatus("missing");
      return;
    }
    const [m, r] = await Promise.all([
      supabase
        .from("project_members")
        .select("user_id, profiles!project_members_user_id_fkey(full_name, username)")
        .eq("project_id", id),
      supabase
        .from("collaboration_requests")
        .select("id, user_id, message, status, created_at, profiles!collaboration_requests_user_id_fkey(full_name, username)")
        .eq("project_id", id)
        .order("created_at", { ascending: true }),
    ]);
    setProject(p as unknown as Project);
    setMembers((m.data ?? []) as unknown as Member[]);
    setRequests((r.data ?? []) as unknown as Request[]);
    setStatus("ready");
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (status === "loading") return <p className="text-gray-400">Loading...</p>;
  if (status === "error")
    return <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load project: {errorText}</p>;
  if (status === "missing" || !project)
    return (
      <div>
        <p className="text-gray-300">This project does not exist.</p>
        <Link href="/projects" className="mt-3 inline-block text-violet-400 hover:underline">
          Back to projects
        </Link>
      </div>
    );

  const isOwner = project.owner_id === profile.id;
  const isMember = members.some((m) => m.user_id === profile.id);
  const myRequest = requests.find((r) => r.user_id === profile.id);
  const pending = requests.filter((r) => r.status === "pending");

  async function ownerUpdate(fields: Record<string, unknown>) {
    setActionError("");
    const supabase = createClient();
    const { data, error } = await supabase.from("projects").update(fields).eq("id", id).select("id");
    if (error || !data || data.length === 0) {
      setActionError(error?.message ?? "You are not allowed to change this project.");
      return;
    }
    await load();
  }

  async function handleDelete() {
    if (!window.confirm("Delete this project permanently?")) return;
    const supabase = createClient();
    const imgsRes = await supabase.from("projects").select("image_urls").eq("id", id).maybeSingle();
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (!error) {
      const marker = "/post-images/";
      const mine = ((imgsRes.data?.image_urls ?? []) as string[])
        .map((u) => (u.indexOf(marker) === -1 ? "" : u.slice(u.indexOf(marker) + marker.length)))
        .filter((p) => p.startsWith(profile.id + "/"));
      if (mine.length > 0) await supabase.storage.from("post-images").remove(mine);
    }
    if (error) {
      setActionError(error.message);
      return;
    }
    router.push("/projects");
  }

  async function sendRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setActionError("");
    const m = message.trim();
    if (m.length < 10 || m.length > 500) {
      setActionError("Please write 10 to 500 characters about why you want to join.");
      return;
    }
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.from("collaboration_requests").insert({ project_id: id, user_id: profile.id, message: m });
    setSending(false);
    if (error) {
      setActionError(error.code === "23505" ? "You already sent a request." : error.message);
      return;
    }
    setMessage("");
    await load();
  }

  async function withdraw(requestId: string) {
    const supabase = createClient();
    await supabase.from("collaboration_requests").delete().eq("id", requestId).eq("user_id", profile.id);
    await load();
  }

  async function answer(r: Request, accept: boolean) {
    setActionError("");
    const supabase = createClient();
    if (accept) {
      const { error: addError } = await supabase.from("project_members").insert({ project_id: id, user_id: r.user_id });
      if (addError && addError.code !== "23505") {
        setActionError(addError.message);
        return;
      }
    }
    const { error } = await supabase
      .from("collaboration_requests")
      .update({ status: accept ? "accepted" : "declined" })
      .eq("id", r.id);
    if (error) {
      setActionError(error.message);
      return;
    }
    await load();
  }

  async function removeMember(userId: string) {
    const text = userId === profile.id ? "Leave this project team?" : "Remove this member from the team?";
    if (!window.confirm(text)) return;
    const supabase = createClient();
    const { error } = await supabase.from("project_members").delete().eq("project_id", id).eq("user_id", userId);
    if (error) {
      setActionError(error.message);
      return;
    }
    await load();
  }

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <Link href="/projects" className="text-sm text-gray-400 hover:text-white">
        &larr; All projects
      </Link>

      <div className="mt-4 rounded-2xl border border-white/10 bg-[#111833] p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">
            {labelFor(projectTypes, project.project_type)}
          </span>
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-gray-400">
            {labelFor(projectStatuses, project.status)}
          </span>
          {project.looking_for_collaborators && (
            <span className="rounded-full border border-green-400/30 bg-green-400/10 px-2 py-0.5 text-green-300">
              Looking for teammates
            </span>
          )}
        </div>
        <h1 className="mt-3 text-3xl font-bold">{project.title}</h1>
        <p className="mt-1 text-sm text-gray-400">
          by {nameOf(project.profiles)}
          {project.profiles?.username ? " (@" + project.profiles.username + ")" : ""} -{" "}
          {new Date(project.created_at).toLocaleDateString()}
        </p>
        <p className="mt-4 whitespace-pre-wrap text-gray-300">{project.description}</p>
        <ProjectMedia projectId={project.id} isOwner={isOwner} />

        <div className="mt-4 flex flex-wrap gap-2">
          {project.tech_stack.map((s) => (
            <span key={s} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">
              {s}
            </span>
          ))}
        </div>

        <div className="mt-4 space-y-1 text-sm">
          {project.github_url && (
            <p>
              Repository:{" "}
              <a href={project.github_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-blue-300 hover:underline">
                {project.github_url}
              </a>
            </p>
          )}
          {project.live_url && (
            <p>
              Live project:{" "}
              <a href={project.live_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-blue-300 hover:underline">
                {project.live_url}
              </a>
            </p>
          )}
        </div>
        <p className="mt-3 text-xs text-gray-500">Links are added by the project owner and are not verified by GlobalTechMedia.</p>

        {project.looking_for_collaborators && project.collaboration_note && (
          <div className="mt-4 rounded-lg bg-green-500/10 p-3 text-sm text-green-200">
            Looking for: {project.collaboration_note}
          </div>
        )}

        {isOwner && (
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4 text-sm">
            <select
              value={project.status}
              onChange={(e) => ownerUpdate({ status: e.target.value })}
              className="rounded-lg border border-white/10 bg-[#0b1020] px-3 py-1.5 text-white"
            >
              {projectStatuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => ownerUpdate({ looking_for_collaborators: !project.looking_for_collaborators })}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-gray-200 hover:bg-white/5"
            >
              {project.looking_for_collaborators ? "Stop looking for teammates" : "Look for teammates"}
            </button>
            <button onClick={handleDelete} className="ml-auto text-red-300 hover:text-red-200">
              Delete project
            </button>
          </div>
        )}
      </div>

      {actionError && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{actionError}</p>}

      <h2 className="mt-8 text-xl font-semibold">Team</h2>
      <div className="mt-3 space-y-2">
        <div className="rounded-lg border border-white/10 bg-[#111833] px-4 py-3 text-sm text-gray-200">
          {nameOf(project.profiles)} <span className="text-xs text-violet-300">Owner</span>
        </div>
        {members.map((m) => (
          <div
            key={m.user_id}
            className="flex items-center justify-between rounded-lg border border-white/10 bg-[#111833] px-4 py-3 text-sm text-gray-200"
          >
            <span>{nameOf(m.profiles)}</span>
            {(isOwner || m.user_id === profile.id) && (
              <button onClick={() => removeMember(m.user_id)} className="text-xs text-red-300 hover:text-red-200">
                {m.user_id === profile.id ? "Leave team" : "Remove"}
              </button>
            )}
          </div>
        ))}
      </div>

      {!isOwner && !isMember && project.looking_for_collaborators && !myRequest && (
        <form onSubmit={sendRequest} className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <h2 className="font-semibold text-blue-300">Ask to join this project</h2>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Introduce yourself and say how you can help."
            className={input}
          />
          <button
            type="submit"
            disabled={sending}
            className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {sending ? "Sending..." : "Send request"}
          </button>
        </form>
      )}

      {myRequest && !isOwner && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-[#111833] p-5 text-sm text-gray-300">
          Your request: <span className="font-medium text-white">{myRequest.status}</span>
          {myRequest.status === "pending" && (
            <button onClick={() => withdraw(myRequest.id)} className="ml-4 text-red-300 hover:text-red-200">
              Withdraw
            </button>
          )}
        </div>
      )}

      {isOwner && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold">Join requests</h2>
          <div className="mt-3 space-y-3">
            {pending.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111833] p-6 text-center text-sm text-gray-400">
                No pending requests.
              </div>
            )}
            {pending.map((r) => (
              <div key={r.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
                <p className="text-sm font-medium text-white">{nameOf(r.profiles)}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">{r.message}</p>
                <div className="mt-3 flex gap-3 text-sm">
                  <button onClick={() => answer(r, true)} className="rounded-lg bg-green-500/20 px-4 py-1.5 text-green-300 hover:bg-green-500/30">
                    Accept
                  </button>
                  <button onClick={() => answer(r, false)} className="rounded-lg bg-red-500/20 px-4 py-1.5 text-red-300 hover:bg-red-500/30">
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}