"use client";

import { useId } from "react";

export default function Logo({
  size = 32,
  showText = true,
  tone = "light",
  textClass = "text-xl",
}: {
  size?: number;
  showText?: boolean;
  tone?: "light" | "dark" | "app";
  textClass?: string;
}) {
  const id = useId().replace(/:/g, "");
  const first = tone === "dark" ? "text-white" : "text-[#1877f2]";
  const second = tone === "dark" ? "text-[#a78bfa]" : tone === "app" ? "text-violet-400" : "text-[#6d28d9]";
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={"gtm" + id} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#1877f2" />
            <stop offset="1" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="12" fill={"url(#gtm" + id + ")"} />
        <circle cx="23" cy="25" r="11" fill="none" stroke="#ffffff" strokeWidth="2.2" />
        <ellipse cx="23" cy="25" rx="5" ry="11" fill="none" stroke="#ffffff" strokeWidth="2" />
        <path d="M12 25h22" stroke="#ffffff" strokeWidth="2" />
        <path d="M31 17l4-4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <circle cx="37" cy="11" r="3.4" fill="#ffffff" />
      </svg>
      {showText && (
        <span className={"font-bold tracking-tight " + textClass}>
          <span className={first}>Global</span>
          <span className={second}>TechMedia</span>
        </span>
      )}
    </span>
  );
}