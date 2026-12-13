"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

type Result = { name: string; ok: boolean; message: string };

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const gone = (d: unknown[] | null) => (d && d.length > 0 ? null : "Nothing was deleted (permission problem).");

export default function WriteTestPage() {
  const { profile } = useProfile();
  const [results, setResults] = useState<Result[] | null>(null);
  const [running, setRunning] = useState(false);

  async function runTest() {
    setRunning(true);
    setResults(null);
    const supabase = createClient();
    const out: Result[] = [];
    const record = (name: string, err: string | null | undefined) => out.push({ name, ok: !err, message: err ?? "Works." });

    // Feed
    const post = await supabase
      .from("posts")
      .insert({ author_id: profile.id, category_id: 1, post_type: "post", title: "Health check test post", body: "Temporary post created by the health check." })
      .select("id")
      .single();
    record("Feed: create a post", post.error?.message);
    if (post.data?.id) {
      const like = await supabase.from("post_likes").insert({ post_id: post.data.id, user_id: profile.id });
      record("Feed: like a post", like.error?.message);
      const save = await supabase.from("bookmarks").insert({ post_id: post.data.id, user_id: profile.id });
      record("Feed: save a post", save.error?.message);
      const com = await supabase.from("comments").insert({ post_id: post.data.id, author_id: profile.id, body: "Temporary test comment." });
      record("Feed: write a comment", com.error?.message);
      const del = await supabase.from("posts").delete().eq("id", post.data.id).select("id");
      record("Feed: delete a post", del.error?.message ?? gone(del.data));
    }

    // Community
    const disc = await supabase
      .from("discussions")
      .insert({ author_id: profile.id, category_id: 1, title: "Health check discussion", body: "Temporary discussion created by the health check." })
      .select("id")
      .single();
    record("Community: ask a question", disc.error?.message);
    if (disc.data?.id) {
      const rep = await supabase.from("discussion_replies").insert({ discussion_id: disc.data.id, author_id: profile.id, body: "Temporary test reply." });
      record("Community: write a reply", rep.error?.message);
      const dd = await supabase.from("discussions").delete().eq("id", disc.data.id).select("id");
      record("Community: delete a question", dd.error?.message ?? gone(dd.data));
    }

    // Projects
    const proj = await supabase
      .from("projects")
      .insert({ owner_id: profile.id, title: "Health check project", description: "Temporary project created by the health check.", project_type: "software", status: "idea", tech_stack: ["Test"], looking_for_collaborators: false })
      .select("id")
      .single();
    record("Projects: publish a project", proj.error?.message);
    if (proj.data?.id) {
      const pd = await supabase.from("projects").delete().eq("id", proj.data.id).select("id");
      record("Projects: delete a project", pd.error?.message ?? gone(pd.data));
    }

    // Events (only some account types can publish)
    if (["company", "college", "mentor", "developer", "admin"].includes(profile.role)) {
      const start = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
      const ev = await supabase
        .from("events")
        .insert({ organizer_id: profile.id, title: "Health check event", description: "Temporary event created by the health check.", event_type: "workshop", format: "online", start_date: start, contact: "healthcheck@example.com" })
        .select("id")
        .single();
      record("Events: publish an event", ev.error?.message);
      if (ev.data?.id) {
        const ed = await supabase.from("events").delete().eq("id", ev.data.id).select("id");
        record("Events: delete an event", ed.error?.message ?? gone(ed.data));
      }
    } else {
      out.push({ name: "Events: publish an event", ok: true, message: "Skipped: this account type cannot publish events. That is expected." });
    }

    // Profile and learning
    const prof = await supabase.from("profiles").update({ full_name: profile.full_name }).eq("id", profile.id).select("id");
    record("Profile: save changes", prof.error?.message ?? gone(prof.data));
    const lp = await supabase.from("learning_progress").insert({ user_id: profile.id, track: "health-test", module_key: "test" });
    record("Learning: tick a module", lp.error?.message);
    await supabase.from("learning_progress").delete().eq("track", "health-test").eq("user_id", profile.id);

    // Photo storage
    try {
      const blob = await (await fetch("data:image/png;base64," + PNG)).blob();
      const path = profile.id + "/healthcheck.png";
      const up = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/png", upsert: true });
      record("Photos: upload a picture", up.error?.message);
      if (!up.error) {
        const rm = await supabase.storage.from("avatars").remove([path]);
        record("Photos: delete a picture", rm.error?.message);
      }
    } catch {
      out.push({ name: "Photos: upload a picture", ok: false, message: "The test could not prepare the picture." });
    }

    // Admin function
    const adm = await supabase.rpc("is_admin");
    record("Admin check function", adm.error?.message);

    // AI assistant
    try {
      const status = await fetch("/api/assistant").then((r) => r.json());
      if (!status.configured) {
        out.push({ name: "AI assistant: key on the server", ok: false, message: "This server has no GEMINI_API_KEY (not added, or added but not redeployed)." });
      } else {
        out.push({ name: "AI assistant: key on the server", ok: true, message: "A key is present." });
        const { data: session } = await supabase.auth.getSession();
        const token = session.session?.access_token ?? "";
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ messages: [{ role: "user", content: "Reply with the single word OK." }] }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok) out.push({ name: "AI assistant: answer", ok: true, message: "Answer received: " + String(data?.answer ?? "").slice(0, 80) });
        else out.push({ name: "AI assistant: answer", ok: false, message: "Status " + res.status + ". " + String(data?.error ?? "No details.") });
      }
    } catch {
      out.push({ name: "AI assistant", ok: false, message: "Could not reach /api/assistant." });
    }

    setResults(out);
    setRunning(false);
  }

  const failed = results ? results.filter((r) => !r.ok) : [];

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Write test</h1>
      <p className="mt-1 text-sm text-gray-400">Creates and then deletes temporary test items. Nothing stays behind. Use an admin account to see AI error details.</p>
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