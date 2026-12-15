"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

const roleInfo: Record<string, { label: string; text: string }> = {
  student: { label: "Student", text: "Learn new technologies, build projects, join challenges and find opportunities." },
  developer: { label: "Developer", text: "Share what you know, show your projects and find people to build with." },
  company: { label: "Company", text: "Share innovations, post challenges and jobs, and discover talent." },
  college: { label: "College", text: "Connect your students with companies, events and innovation challenges." },
  mentor: { label: "Mentor / Professional", text: "Guide learners, answer questions and support projects." },
  admin: { label: "Administrator", text: "Keep the platform safe: verification, reports and moderation." },
};

type Action = { href: string; label: string; text: string };

const actions: Record<string, Action[]> = {
  student: [
    { href: "/learning", label: "Continue learning", text: "Follow a roadmap and tick off modules." },
    { href: "/challenges", label: "Company challenges", text: "Solve real problems from companies." },
    { href: "/projects", label: "Show a project", text: "Publish your work and find teammates." },
    { href: "/jobs", label: "Find internships", text: "Browse jobs from verified companies." },
  ],
  developer: [
    { href: "/projects", label: "Publish a project", text: "Show your work and find collaborators." },
    { href: "/community", label: "Answer questions", text: "Help others in the community." },
    { href: "/feed", label: "Share a post", text: "Post a tutorial, insight or update." },
    { href: "/jobs", label: "Browse jobs", text: "Find roles and freelance work." },
  ],
  company: [
    { href: "/companies", label: "Your company page", text: "Create or edit your page and post updates." },
    { href: "/challenges", label: "Post a challenge", text: "Verified companies can publish challenges." },
    { href: "/jobs", label: "Post a job", text: "Verified companies can list openings." },
    { href: "/events", label: "Publish an event", text: "Organize a hackathon or workshop." },
  ],
  college: [
    { href: "/events", label: "Publish an event", text: "Announce hackathons and workshops." },
    { href: "/companies", label: "Find companies", text: "Discover companies to partner with." },
    { href: "/challenges", label: "Industry challenges", text: "See challenges your students can join." },
    { href: "/projects", label: "Student projects", text: "See what students are building." },
  ],
  mentor: [
    { href: "/community", label: "Answer questions", text: "Share your expertise with learners." },
    { href: "/projects", label: "Review projects", text: "Find projects that need guidance." },
    { href: "/learning", label: "Learning roadmaps", text: "See what learners are studying." },
    { href: "/messages", label: "Messages", text: "Answer message requests." },
  ],
  admin: [
    { href: "/admin", label: "Admin dashboard", text: "Verify companies and events, review reports." },
    { href: "/admin/members", label: "Members", text: "Suspend or restore accounts." },
    { href: "/admin/invites", label: "Invite codes", text: "Create codes for new members." },
    { href: "/health", label: "Health check", text: "Test that every feature is connected." },
  ],
};

type PostRow = {
  id: string;
  title: string;
  created_at: string;
  profiles: { full_name: string | null; username: string | null } | null;
  technology_categories: { name: string } | null;
};
type EventRow = { id: string; title: string; start_date: string; format: string };

export default function DashboardPage() {
  const { profile, email } = useProfile();
  const info = roleInfo[profile.role] ?? roleInfo.student;
  const list = actions[profile.role] ?? actions.student;
  const incomplete = !profile.username || !profile.bio;

  const [stats, setStats] = useState<{ posts: number; projects: number; learning: number; unread: number } | null>(null);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [hasInterests, setHasInterests] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const now = new Date().toISOString();

      const interests = await supabase.from("user_interests").select("category_id").eq("user_id", profile.id);
      const ids = interests.error ? [] : (interests.data ?? []).map((r: { category_id: number }) => r.category_id);

      let postQuery = supabase
        .from("posts")
        .select("id, title, created_at, profiles!posts_author_id_fkey(full_name, username), technology_categories(name)")
        .order("created_at", { ascending: false })
        .limit(5);
      if (ids.length > 0) postQuery = postQuery.in("category_id", ids);

      const [p, pr, lp, n, latest, upcoming] = await Promise.all([
        supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", profile.id),
        supabase.from("projects").select("id", { count: "exact", head: true }).eq("owner_id", profile.id),
        supabase.from("learning_progress").select("module_key", { count: "exact", head: true }),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("is_read", false),
        postQuery,
        supabase.from("events").select("id, title, start_date, format").gte("start_date", now).order("start_date", { ascending: true }).limit(3),
      ]);
      setStats({ posts: p.count ?? 0, projects: pr.count ?? 0, learning: lp.count ?? 0, unread: n.count ?? 0 });
      setPosts((latest.data ?? []) as unknown as PostRow[]);
      setEvents((upcoming.data ?? []) as EventRow[]);
      setHasInterests(ids.length > 0);
      setLoaded(true);
    }
    load();
  }, [profile.id]);

  const stat = (label: string, value: number | undefined, href: string) => (
    <Link href={href} className="rounded-2xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
      <p className="text-2xl font-bold text-white">{value === undefined ? "-" : value}</p>
      <p className="mt-1 text-xs text-gray-400">{label}</p>
    </Link>
  );

  return (
    <div className="max-w-4xl">
      <p className="inline-block rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-xs font-medium text-violet-300">
        {info.label} account
      </p>
      <h1 className="mt-4 text-3xl font-bold">Welcome, {profile.full_name || email}</h1>
      <p className="mt-2 text-gray-400">{info.text}</p>

      {incomplete && (
        <div className="mt-6 rounded-2xl border border-blue-400/30 bg-blue-400/10 p-5">
          <h2 className="font-semibold text-blue-300">Complete your profile</h2>
          <p className="mt-1 text-sm text-gray-300">Add a username and a short bio so others can find and know you.</p>
          <Link href="/profile" className="mt-3 inline-block rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            Edit profile
          </Link>
        </div>
      )}

      {loaded && !hasInterests && (
        <div className="mt-6 rounded-2xl border border-violet-400/30 bg-violet-400/10 p-5">
          <h2 className="font-semibold text-violet-300">Choose your interests</h2>
          <p className="mt-1 text-sm text-gray-300">Pick the technology topics you care about, and we will show posts from them first.</p>
          <Link href="/interests" className="mt-3 inline-block rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            Choose interests
          </Link>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stat("Your posts", stats?.posts, "/feed")}
        {stat("Your projects", stats?.projects, "/projects")}
        {stat("Learning modules done", stats?.learning, "/learning")}
        {stat("Unread notifications", stats?.unread, "/notifications")}
      </div>

      <h2 className="mt-8 text-xl font-semibold">What would you like to do?</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {list.map((a) => (
          <Link key={a.href} href={a.href} className="rounded-2xl border border-white/10 bg-[#111833] p-4 hover:border-violet-400/50">
            <p className="font-medium text-white">{a.label}</p>
            <p className="mt-1 text-sm text-gray-400">{a.text}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">{hasInterests ? "For you" : "Latest in the Tech Feed"}</h2>
            {hasInterests && <Link href="/interests" className="text-sm text-violet-300 hover:underline">Change interests</Link>}
          </div>
          <div className="mt-3 space-y-2">
            {loaded && posts.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111833] p-5 text-sm text-gray-400">
                {hasInterests ? "No posts in your topics yet. Be the first to share something." : "No posts yet. Be the first to share something."}
              </div>
            )}
            {posts.map((p) => (
              <Link key={p.id} href="/feed" className="block rounded-xl border border-white/10 bg-[#111833] p-3 hover:border-violet-400/50">
                <p className="text-sm font-medium text-white">{p.title}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {p.profiles?.full_name || p.profiles?.username || "Member"}
                  {p.technology_categories ? " - " + p.technology_categories.name : ""} - {new Date(p.created_at).toLocaleDateString()}
                </p>
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-xl font-semibold">Upcoming events</h2>
          <div className="mt-3 space-y-2">
            {loaded && events.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111833] p-5 text-sm text-gray-400">No upcoming events yet.</div>
            )}
            {events.map((e) => (
              <Link key={e.id} href="/events" className="block rounded-xl border border-white/10 bg-[#111833] p-3 hover:border-violet-400/50">
                <p className="text-sm font-medium text-white">{e.title}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {new Date(e.start_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} - {e.format}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-8 text-sm text-gray-500">Signed in as {email}</p>
    </div>
  );
}