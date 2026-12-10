"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Result = { name: string; ok: boolean; message: string };

export default function WriteTestPage() {
  const { profile } = useProfile();
  const [results, setResults] = useState<Result[] | null>(null);
  const [running, setRunning] = useState(false);

  async function runTest() {
    setRunning(true);
    setResults(null);
    const supabase = createClient();
    const out: Result[] = [];
    const record = (name: string, err: string | null | undefined) =>
      out.push({ name, ok: !err, message: err ?? "Works." });

    // Feed
    const post = await supabase
      .from("posts")
      .insert({ author_id: profile.id, category_id: 1, post_type: "post", title: "Health check test post", body: "Temporary post created by the health check." })
      .select("id")
      .single();
    record("Feed: create a post", post.error?.message);
    const postId = post.data?.id as string | undefined;

    if (postId) {
      const like = await supabase.from("post_likes").insert({ post_id: postId, user_id: profile.id });
      record("Feed: like a post", like.error?.message);
      const save = await supabase.from("bookmarks").insert({ post_id: postId, user_id: profile.id });
      record("Feed: save a post", save.error?.message);
      const com = await supabase.from("comments").insert({ post_id: postId, author_id: profile.id, body: "Temporary test comment." });
      record("Feed: write a comment", com.error?.message);
      const del = await supabase.from("posts").delete().eq("id", postId).select("id");
      record("Feed: delete a post", del.error?.message ?? (del.data && del.data.length > 0 ? null : "Nothing was deleted (permission problem)."));
    } else {
      out.push({ name: "Feed: like, save, comment, delete", ok: false, message: "Skipped because creating the post failed." });
    }

    // Projects
    const proj = await supabase
      .from("projects")
      .insert({
        owner_id: profile.id,
        title: "Health check project",
        description: "Temporary project created by the health check.",
        project_type: "software",
        status: "idea",
        tech_stack: ["Test"],
        looking_for_collaborators: false,
      })
      .select("id")
      .single();
    record("Projects: publish a project", proj.error?.message);
    if (proj.data?.id) {
      const pd = await supabase.from("projects").delete().eq("id", proj.data.id).select("id");
      record("Projects: delete a project", pd.error?.message ?? (pd.data && pd.data.length > 0 ? null : "Nothing was deleted (permission problem)."));
    }

    // Profile
    const prof = await supabase.from("profiles").update({ full_name: profile.full_name }).eq("id", profile.id).select("id");
    record("Profile: save changes", prof.error?.message ?? (prof.data && prof.data.length > 0 ? null : "Nothing was saved (permission problem)."));

    // Learning
    const lp = await supabase.from("learning_progress").insert({ user_id: profile.id, track: "health-test", module_key: "test" });
    record("Learning: tick a module", lp.error?.message);
    await supabase.from("learning_progress").delete().eq("track", "health-test").eq("user_id", profile.id);

    setResults(out);
    setRunning(false);
  }

  const failed = results ? results.filter((r) => !r.ok) : [];

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Write test</h1>
      <p className="mt-1 text-sm text-gray-400">Creates and then deletes temporary test items to check that saving works. Nothing stays behind.</p>
      <button onClick={runTest} disabled={running} className="mt-6 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
        {running ? "Testing..." : "Run write test"}
      </button>
      {results && (
        <>
          <p className={"mt-6 rounded-lg px-3 py-2 text-sm " + (failed.length === 0 ? "bg-green-500/10 text-green-300" : "bg-red-500/10 text-red-300")}>
            {results.length - failed.length} of {results.length} checks passed.
          </p>
          <div className="mt-4 space-y-2">
            {[...failed, ...results.filter((r) => r.ok)].map((r) => (
              <div key={r.name} className={"rounded-xl border p-3 " + (r.ok ? "border-green-400/20 bg-green-400/5" : "border-red-400/40 bg-red-400/10")}>
                <p className="text-sm font-medium text-white">{r.ok ? "OK" : "PROBLEM"} - {r.name}</p>
                <p className={"mt-1 text-xs " + (r.ok ? "text-gray-400" : "text-red-200")}>{r.message}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}