"use client";

import Link from "next/link";
import { useProfile } from "@/lib/profile-context";

const roleInfo: Record<string, { label: string; text: string }> = {
  student: { label: "Student", text: "Learning roadmaps, projects, challenges and opportunities will appear here." },
  developer: { label: "Developer", text: "Your portfolio, tutorials and collaboration requests will appear here." },
  company: { label: "Company", text: "Challenges, job listings and applicant tools will appear here after verification." },
  college: { label: "College", text: "Student communities, events and participation reports will appear here." },
  mentor: { label: "Mentor / Professional", text: "Mentorship requests and project reviews will appear here." },
  admin: { label: "Administrator", text: "User management, verification and moderation tools will appear here." },
};

export default function DashboardPage() {
  const { profile, email } = useProfile();
  const info = roleInfo[profile.role] ?? roleInfo.student;
  const incomplete = !profile.username || !profile.bio;

  return (
    <div>
      <p className="inline-block rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-xs font-medium text-violet-300">
        {info.label} account
      </p>
      <h1 className="mt-4 text-3xl font-bold">Welcome, {profile.full_name || email}</h1>
      <p className="mt-2 text-gray-400">{info.text}</p>

      {incomplete && (
        <div className="mt-8 rounded-2xl border border-blue-400/30 bg-blue-400/10 p-6">
          <h2 className="font-semibold text-blue-300">Complete your profile</h2>
          <p className="mt-1 text-sm text-gray-300">Add a username and a short bio so others can find and know you.</p>
          <Link
            href="/profile"
            className="mt-4 inline-block rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Edit profile
          </Link>
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-white/10 bg-[#111833] p-6">
        <h2 className="font-semibold text-blue-300">Your account</h2>
        <p className="mt-2 text-sm text-gray-400">Email: {email}</p>
        <p className="text-sm text-gray-400">Role: {info.label}</p>
      </div>
    </div>
  );
}