"use client";

import { useState } from "react";
import { ThumbsUp, Heart, Lightbulb, PartyPopper } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase";

const options: { key: string; label: string; Icon: LucideIcon; color: string }[] = [
  { key: "like", label: "Like", Icon: ThumbsUp, color: "#1877f2" },
  { key: "love", label: "Love", Icon: Heart, color: "#e41e3f" },
  { key: "insightful", label: "Insightful", Icon: Lightbulb, color: "#f59e0b" },
  { key: "celebrate", label: "Celebrate", Icon: PartyPopper, color: "#7c3aed" },
];

type Reaction = { user_id: string; reaction?: string | null };

export default function ReactionBar({
  postId,
  reactions,
  myId,
  onChanged,
}: {
  postId: string;
  reactions: Reaction[];
  myId: string;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const kindOf = (r: Reaction) => r.reaction || "like";
  const mine = reactions.find((r) => r.user_id === myId);
  const myKind = mine ? kindOf(mine) : null;
  const current = options.find((o) => o.key === myKind) ?? null;
  const counts: Record<string, number> = {};
  for (const r of reactions) counts[kindOf(r)] = (counts[kindOf(r)] ?? 0) + 1;

  async function choose(key: string | null) {
    setError("");
    setOpen(false);
    setBusy(true);
    const supabase = createClient();
    if (mine) {
      const del = await supabase.from("post_likes").delete().eq("post_id", postId).eq("user_id", myId);
      if (del.error) {
        setBusy(false);
        return setError("Could not update: " + del.error.message);
      }
    }
    if (key !== null && key !== myKind) {
      let ins = await supabase.from("post_likes").insert({ post_id: postId, user_id: myId, reaction: key });
      if (ins.error && key === "like") {
        ins = await supabase.from("post_likes").insert({ post_id: postId, user_id: myId });
      }
      if (ins.error) {
        setBusy(false);
        onChanged();
        return setError("Could not react. Did you run the reactions SQL in Supabase? " + ins.error.message);
      }
    }
    setBusy(false);
    onChanged();
  }

  return (
    <div className="relative flex flex-wrap items-center gap-3">
      <div className="flex items-center overflow-hidden rounded-lg border border-white/10">
        <button
          type="button"
          disabled={busy}
          onClick={() => choose(mine ? null : "like")}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium hover:bg-white/5 disabled:opacity-50"
          style={current ? { color: current.color } : undefined}
        >
          {current ? <current.Icon size={16} /> : <ThumbsUp size={16} />}
          <span className={current ? "" : "text-gray-400"}>{current ? current.label : "Like"}</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setOpen(!open)}
          className="border-l border-white/10 px-2 py-1.5 text-xs text-gray-400 hover:bg-white/5 disabled:opacity-50"
          aria-label="Choose a reaction"
        >
          More
        </button>
      </div>

      {open && (
        <div className="absolute bottom-full left-0 z-10 mb-2 flex gap-1 rounded-xl border border-white/10 bg-[#111833] p-1.5 shadow-lg">
          {options.map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => choose(o.key)}
              title={o.label}
              className="flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-[11px] hover:bg-white/10"
              style={{ color: o.color }}
            >
              <o.Icon size={20} />
              {o.label}
            </button>
          ))}
        </div>
      )}

      {reactions.length > 0 && (
        <span className="flex items-center gap-2 text-xs text-gray-400">
          {options
            .filter((o) => counts[o.key] > 0)
            .map((o) => (
              <span key={o.key} className="inline-flex items-center gap-1" title={o.label}>
                <o.Icon size={14} style={{ color: o.color }} />
                {counts[o.key]}
              </span>
            ))}
        </span>
      )}
      {error && <span className="basis-full rounded-lg bg-red-500/10 px-3 py-1.5 text-xs text-red-300">{error}</span>}
    </div>
  );
}