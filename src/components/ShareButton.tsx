"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export default function ShareButton({ path, title }: { path: string; title?: string }) {
  const [msg, setMsg] = useState("");

  async function share() {
    const url = window.location.origin + path;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: title ?? "GlobalTechMedia", url });
      } catch {
        // the person closed the share sheet
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMsg("Link copied");
      setTimeout(() => setMsg(""), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <button type="button" onClick={share} className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white">
      <Share2 size={16} />
      {msg || "Share"}
    </button>
  );
}