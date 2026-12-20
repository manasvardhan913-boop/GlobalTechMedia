"use client";

import { useEffect, useState } from "react";
import { PenLine, Flame, FolderKanban, MessageCircle, CheckCircle2, Users, GraduationCap, Award } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Stats = { posts: number; projects: number; accepted: number; replies: number; followers: number; modules: number | null };

type Badge = {
  key: string;
  title: string;
  hint: string;
  Icon: LucideIcon;
  color: string;
  goal: number;
  value: (s: Stats) => number | null;
};

const badges: Badge[] = [
  { key: "first-post", title: "First post", hint: "Share your first post", Icon: PenLine, color: "#1877f2", goal: 1, value: (s) => s.posts },
  { key: "contributor", title: "Contributor", hint: "Share 5 posts", Icon: Flame, color: "#ea580c", goal: 5, value: (s) => s.posts },
  { key: "builder", title: "Builder", hint: "Publish a project", Icon: FolderKanban, color: "#7c3aed", goal: 1, value: (s) => s.projects },
  { key: "helper", title: "Helper", hint: "Write 3 replies in Community", Icon: MessageCircle, color: "#0891b2", goal: 3, value: (s) => s.replies },
  { key: "solver", title: "Problem solver", hint: "Get an answer accepted", Icon: CheckCircle2, color: "#16a34a", goal: 1, value: (s) => s.accepted },
  { key: "rising", title: "Rising voice", hint: "Get 5 followers", Icon: Users, color: "#db2777", goal: 5, value: (s) => s.followers },
  { key: "learner", title: "Learner", hint: "Complete 5 learning modules", Icon: GraduationCap, color: "#0d9488", goal: 5, value: (s) => s.modules },
  { key: "scholar", title: "Dedicated learner", hint: "Complete 10 learning modules", Icon: Award, color: "#b45309", goal: 10, value: (s) => s.modules },
];

export default function Badges({ userId, isMe, compact = false }: { userId: string; isMe: boolean; compact?: boolean }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const head = { count: "exact" as const, head: true };
      const [p, pr, acc, rep, fol, lp] = await Promise.all([
        supabase.from("posts").select("id", head).eq("author_id", userId),
        supabase.from("projects").select("id", head).eq("owner_id", userId),
        supabase.from("discussion_replies").select("id", head).eq("author_id", userId).eq("is_accepted", true),
        supabase.from("discussion_replies").select("id", head).eq("author_id", userId),
        supabase.rpc("follow_counts", { p_user: userId }),
        isMe ? supabase.from("learning_progress").select("module_key", head) : Promise.resolve(null),
      ]);
      if (cancelled) return;
      const row = fol.data && fol.data[0] ? fol.data[0] : null;
      setStats({
        posts: p.count ?? 0,
        projects: pr.count ?? 0,
        accepted: acc.count ?? 0,
        replies: rep.count ?? 0,
        followers: row ? Number(row.followers) : 0,
        modules: lp ? lp.count ?? 0 : null,
      });
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [userId, isMe]);

  if (!stats) return compact ? null : <div className="skeleton h-24 rounded-xl" />;

  const visible = badges.filter((b) => b.value(stats) !== null);
  const earned = visible.filter((b) => (b.value(stats) ?? 0) >= b.goal);

  if (compact) {
    if (earned.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-2">
        {earned.map((b) => (
          <span
            key={b.key}
            title={b.hint}
            className="inline-flex items-center gap-1 rounded-full border bg-white/5 px-2.5 py-1 text-xs font-medium"
            style={{ color: b.color, borderColor: b.color }}
          >
            <b.Icon size={14} />
            {b.title}
          </span>
        ))}
      </div>
    );
  }

  const shown = isMe ? visible : earned;
  return (
    <div>
      <h3 className="font-semibold text-white">Badges</h3>
      <p className="mt-1 text-xs text-gray-400">
        {earned.length} of {visible.length} earned{isMe ? ". Learning badges are visible only to you." : ""}
      </p>
      {shown.length === 0 && <p className="mt-3 text-sm text-gray-400">No badges yet.</p>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {shown.map((b) => {
          const v = b.value(stats) ?? 0;
          const done = v >= b.goal;
          return (
            <div
              key={b.key}
              className="flex items-center gap-3 rounded-xl border border-white/10 p-3"
              style={{ borderColor: done ? b.color : undefined, opacity: done ? 1 : 0.7 }}
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ background: done ? b.color : "#9ca3af", color: "#ffffff" }}
              >
                <b.Icon size={20} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white">{b.title}</span>
                <span className="block text-xs text-gray-400">
                  {done ? b.hint : b.hint + " (" + Math.min(v, b.goal) + " of " + b.goal + ")"}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}