import { createClient } from "@/lib/supabase";

export type Helper = { id: string; name: string; avatar: string | null; accepted: number; replies: number };

type Row = {
  author_id: string;
  is_accepted: boolean;
  profiles: { full_name: string | null; username: string | null; avatar_url: string | null } | null;
  discussions: { author_id: string } | null;
};

export async function loadHelpers(days: number | null, limit: number): Promise<{ helpers: Helper[]; error: string }> {
  const supabase = createClient();
  let query = supabase
    .from("discussion_replies")
    .select("author_id, is_accepted, created_at, profiles!discussion_replies_author_id_fkey(full_name, username, avatar_url), discussions(author_id)")
    .limit(5000);
  if (days !== null) {
    query = query.gte("created_at", new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString());
  }
  const { data, error } = await query;
  if (error) return { helpers: [], error: error.message };

  const map = new Map<string, Helper>();
  for (const r of (data ?? []) as unknown as Row[]) {
    if (r.discussions && r.discussions.author_id === r.author_id) continue;
    let h = map.get(r.author_id);
    if (!h) {
      h = {
        id: r.author_id,
        name: r.profiles?.full_name || r.profiles?.username || "Member",
        avatar: r.profiles?.avatar_url ?? null,
        accepted: 0,
        replies: 0,
      };
      map.set(r.author_id, h);
    }
    h.replies += 1;
    if (r.is_accepted) h.accepted += 1;
  }
  const helpers = Array.from(map.values())
    .sort((a, b) => b.accepted - a.accepted || b.replies - a.replies)
    .slice(0, limit);
  return { helpers, error: "" };
}