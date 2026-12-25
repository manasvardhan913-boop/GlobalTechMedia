"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

const sources = [
  { name: "profile", table: "profiles", col: "id" },
  { name: "posts", table: "posts", col: "author_id" },
  { name: "comments", table: "comments", col: "author_id" },
  { name: "discussions", table: "discussions", col: "author_id" },
  { name: "discussion_replies", table: "discussion_replies", col: "author_id" },
  { name: "projects", table: "projects", col: "owner_id" },
  { name: "bookmarks", table: "bookmarks", col: "user_id" },
  { name: "post_likes", table: "post_likes", col: "user_id" },
  { name: "learning_progress", table: "learning_progress", col: "user_id" },
  { name: "job_applications", table: "job_applications", col: "user_id" },
  { name: "challenge_registrations", table: "challenge_registrations", col: "user_id" },
  { name: "challenge_submissions", table: "challenge_submissions", col: "user_id" },
  { name: "event_registrations", table: "event_registrations", col: "user_id" },
  { name: "messages_sent", table: "messages", col: "sender_id" },
  { name: "notifications", table: "notifications", col: "user_id" },
  { name: "reports_made", table: "reports", col: "reporter_id" },
  { name: "college_membership", table: "college_students", col: "student_id" },
  { name: "mentor_profile", table: "mentor_profiles", col: "user_id" },
  { name: "mentorship_requests_sent", table: "mentorship_requests", col: "student_id" },
  { name: "quiz_attempts", table: "quiz_attempts", col: "user_id" },
  { name: "following", table: "user_follows", col: "follower_id" },
];

export default function SettingsPage() {
  const { profile, email } = useProfile();
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState("");

  async function exportData() {
    setExporting(true);
    setExportMsg("");
    const supabase = createClient();
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), email };
    const problems: string[] = [];
    for (const s of sources) {
      const { data, error } = await supabase.from(s.table).select("*").eq(s.col, profile.id).limit(5000);
      if (error) problems.push(s.name + ": " + error.message);
      else out[s.name] = data;
    }
    if (problems.length > 0) out.problems = problems;
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "globaltechmedia-my-data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExporting(false);
    setExportMsg(problems.length > 0 ? "Downloaded, but some parts could not be included." : "Your data was downloaded.");
  }

  async function deleteAccount() {
    setDeleteErr("");
    if (profile.role === "admin") return setDeleteErr("Administrator accounts cannot be deleted here.");
    if (confirmText !== "DELETE") return setDeleteErr("Type DELETE in capital letters to confirm.");
    setDeleting(true);
    const supabase = createClient();
    const listed = await supabase.storage.from("avatars").list(profile.id);
    const files = (listed.data ?? []).map((f) => profile.id + "/" + f.name);
    if (files.length > 0) await supabase.storage.from("avatars").remove(files);
    const listedPosts = await supabase.storage.from("post-images").list(profile.id);
    const postFiles = (listedPosts.data ?? []).map((f) => profile.id + "/" + f.name);
    if (postFiles.length > 0) await supabase.storage.from("post-images").remove(postFiles);
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setDeleting(false);
      return setDeleteErr(error.message);
    }
    await supabase.auth.signOut();
    router.replace("/");
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="mt-1 text-sm text-gray-400">Signed in as {email}</p>

      <div className="mt-6 rounded-2xl border border-white/10 bg-[#111833] p-6">
        <h2 className="font-semibold text-blue-300">Download my data</h2>
        <p className="mt-2 text-sm text-gray-300">
          Get a file with your profile, posts, comments, projects, applications, messages you sent and more.
        </p>
        <button
          onClick={exportData}
          disabled={exporting}
          className="mt-4 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {exporting ? "Preparing..." : "Download my data"}
        </button>
        {exportMsg && <p className="mt-3 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-300">{exportMsg}</p>}
      </div>

      <div className="mt-6 rounded-2xl border border-red-400/30 bg-red-400/5 p-6">
        <h2 className="font-semibold text-red-300">Delete my account</h2>
        <p className="mt-2 text-sm text-gray-300">
          This permanently deletes your profile and photo, your posts, comments, discussions, projects, applications and submissions, the messages you sent, and any company page you created (with its jobs and challenges). It cannot be undone.
        </p>
        {profile.role === "admin" ? (
          <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-300">
            Administrator accounts cannot be deleted here. Ask another admin to change your role first.
          </p>
        ) : (
          <>
            <p className="mt-4 text-sm text-gray-300">Type DELETE to confirm:</p>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-red-400"
            />
            {deleteErr && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{deleteErr}</p>}
            <button
              onClick={deleteAccount}
              disabled={deleting}
              className="mt-4 rounded-lg bg-red-500/30 px-5 py-2 text-sm font-semibold text-red-200 hover:bg-red-500/40 disabled:opacity-50"
            >
              {deleting ? "Deleting..." : "Delete my account"}
            </button>
          </>
        )}
      </div>

      <p className="mt-6 text-xs text-gray-500">
        Read our <Link href="/privacy" className="text-violet-400 hover:underline">Privacy Policy</Link> and{" "}
        <Link href="/terms" className="text-violet-400 hover:underline">Terms of Use</Link>.
      </p>
    </div>
  );
}