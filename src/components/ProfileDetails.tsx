"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase";

type Extra = {
  headline: string | null;
  skills: string[] | null;
  education_level: string | null;
  institution: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
};

const levels: Record<string, string> = {
  high_school: "High school",
  diploma: "Diploma",
  bachelors: "Bachelor's degree",
  masters: "Master's degree",
  phd: "PhD",
  self_taught: "Self-taught",
  other: "Other",
};

export default function ProfileDetails({ userId, isMe, compact = false }: { userId: string; isMe: boolean; compact?: boolean }) {
  const [x, setX] = useState<Extra | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("profiles")
        .select("headline, skills, education_level, institution, github_url, linkedin_url, portfolio_url")
        .eq("id", userId)
        .maybeSingle();
      if (!cancelled && !error && data) setX(data as Extra);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!x) return null;
  const skills = x.skills ?? [];

  if (compact) {
    if (!x.headline && skills.length === 0) return null;
    return (
      <div className="mt-3">
        {x.headline && <p className="text-sm text-gray-300">{x.headline}</p>}
        {skills.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {skills.slice(0, 6).map((s) => (
              <span key={s} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{s}</span>
            ))}
            {skills.length > 6 && <span className="text-xs text-gray-400">+{skills.length - 6} more</span>}
          </div>
        )}
      </div>
    );
  }

  const links = [
    { label: "GitHub", url: x.github_url },
    { label: "LinkedIn", url: x.linkedin_url },
    { label: "Portfolio", url: x.portfolio_url },
  ].filter((l) => l.url);
  const education = [x.education_level ? levels[x.education_level] ?? x.education_level : "", x.institution ?? ""].filter(Boolean).join(" - ");
  const empty = !x.headline && skills.length === 0 && !education && links.length === 0;

  if (empty) {
    if (!isMe) return null;
    return (
      <p className="mt-4 rounded-lg bg-white/5 px-3 py-2 text-sm text-gray-400">
        Add your skills, education and portfolio links in <Link href="/profile" className="text-[#1877f2] hover:underline">Edit profile</Link> so others can see what you can do.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      {x.headline && <p className="text-sm font-medium text-white">{x.headline}</p>}
      {skills.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white">Skills</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-blue-300">{s}</span>
            ))}
          </div>
        </div>
      )}
      {education && (
        <div>
          <h3 className="text-sm font-semibold text-white">Education</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-gray-300"><GraduationCap size={16} /> {education}</p>
        </div>
      )}
      {links.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-white">Links</h3>
          <div className="mt-2 flex flex-wrap gap-3">
            {links.map((l) => (
              <a key={l.label} href={l.url as string} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-sm text-[#1877f2] hover:bg-white/5">
                <ExternalLink size={14} /> {l.label}
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-gray-500">Links are added by the member and are not verified by GlobalTechMedia.</p>
        </div>
      )}
    </div>
  );
}