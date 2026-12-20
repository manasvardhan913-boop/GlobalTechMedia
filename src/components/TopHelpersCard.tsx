"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadHelpers, Helper } from "@/lib/helpers";
import Avatar from "@/components/Avatar";

export default function TopHelpersCard() {
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadHelpers(30, 3).then((r) => {
      setHelpers(r.helpers);
      setFailed(Boolean(r.error));
      setReady(true);
    });
  }, []);

  if (failed) return null;

  return (
    <div className="rounded-xl border border-white/10 bg-[#111833] p-4">
      <h3 className="font-semibold text-white">Top helpers this month</h3>
      <div className="mt-3 space-y-1">
        {ready && helpers.length === 0 && <p className="text-sm text-gray-400">No answers yet this month.</p>}
        {helpers.map((h, i) => (
          <Link key={h.id} href={"/members/" + h.id} className="flex items-center gap-2 rounded-lg p-2 hover:bg-white/5">
            <span className="w-4 text-xs text-gray-400">{i + 1}</span>
            <Avatar url={h.avatar} name={h.name} size={28} />
            <span className="min-w-0 flex-1 truncate text-sm text-white">{h.name}</span>
            <span className="shrink-0 text-xs text-gray-400">{h.accepted} accepted</span>
          </Link>
        ))}
      </div>
      <Link href="/community/helpers" className="mt-2 inline-block text-sm text-[#1877f2] hover:underline">See all helpers</Link>
    </div>
  );
}