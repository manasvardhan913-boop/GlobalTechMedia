"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadHelpers, Helper } from "@/lib/helpers";
import Avatar from "@/components/Avatar";

const medal = ["#f59e0b", "#9ca3af", "#b45309"];

export default function HelpersPage() {
  const [period, setPeriod] = useState<"month" | "all">("month");
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadHelpers(period === "month" ? 30 : null, 20).then((r) => {
      if (cancelled) return;
      setHelpers(r.helpers);
      setError(r.error);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const tab = (key: "month" | "all", label: string) => (
    <button
      key={key}
      onClick={() => setPeriod(key)}
      className={"px-5 py-2.5 text-sm font-medium border-b-[3px] " + (period === key ? "border-[#1877f2] text-[#1877f2]" : "border-transparent text-gray-400 hover:bg-white/5")}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-3xl">
      <Link href="/community" className="text-sm text-gray-400 hover:text-white">&larr; Back to Community</Link>
      <h1 className="mt-3 text-3xl font-bold">Top helpers</h1>
      <p className="mt-1 text-sm text-gray-400">
        Members who answer questions in the Community, ranked by accepted answers, then by replies. Replies to your own questions do not count.
      </p>

      <div className="mt-5 flex border-b border-white/10">
        {tab("month", "This month")}
        {tab("all", "All time")}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">Could not load the list: {error}</p>}

      <div className="mt-4 space-y-2">
        {loading && [0, 1, 2].map((i) => <div key={i} className="skeleton h-16 rounded-2xl" />)}
        {!loading && !error && helpers.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-sm text-gray-400">
            No answers yet. Be the first: open a question in the <Link href="/community" className="text-[#1877f2] hover:underline">Community</Link> and reply.
          </div>
        )}
        {helpers.map((h, i) => (
          <Link key={h.id} href={"/members/" + h.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111833] p-3 hover:border-violet-400/50">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
              style={i < 3 ? { background: medal[i], color: "#ffffff" } : { background: "#e4e6eb", color: "#65676b" }}
            >
              {i + 1}
            </span>
            <Avatar url={h.avatar} name={h.name} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-white">{h.name}</span>
              <span className="block text-xs text-gray-400">{h.accepted} accepted answer{h.accepted === 1 ? "" : "s"} - {h.replies} repl{h.replies === 1 ? "y" : "ies"}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}