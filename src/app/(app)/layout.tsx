"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { ProfileContext, Profile } from "@/lib/profile-context";
import { navItems } from "@/lib/nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [menuOpen, setMenuOpen] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!profile) return;
    const me = profile.id;
    let cancelled = false;
    async function refresh() {
      const supabase = createClient();
      const [n, m] = await Promise.all([
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("is_read", false),
        supabase.from("messages").select("id", { count: "exact", head: true }).is("read_at", null).neq("sender_id", me),
      ]);
      if (!cancelled) setCounts({ "/notifications": n.count ?? 0, "/messages": m.count ?? 0 });
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [profile, pathname]);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace("/login");
        return;
      }
      setEmail(userData.user.email ?? "");
      const { data, error } = await supabase
        .from("profiles")
        .select("id, role, full_name, username, bio, avatar_url, suspended")
        .eq("id", userData.user.id)
        .single();
      if (error || !data) {
        setStatus("error");
        return;
      }
      setProfile(data as Profile);
      setStatus("ready");
    }
    load();
  }, [router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (status === "loading") {
    return <main className="flex min-h-screen items-center justify-center text-gray-400">Loading...</main>;
  }

  if (status === "error" || !profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 text-gray-300">
        <p>We could not load your profile. Make sure the database setup (SQL) was run.</p>
        <button onClick={handleSignOut} className="rounded-lg border border-white/20 px-4 py-2 hover:bg-white/5">
          Sign out
        </button>
      </main>
    );
  }

  const links = (profile.role === "admin" ? [...navItems, { href: "/admin", label: "Admin" }] : navItems).map((item) => {
    const active = pathname === item.href;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMenuOpen(false)}
        className={
          "block rounded-lg px-3 py-2 text-sm " +
          (active ? "bg-violet-500/15 font-medium text-violet-300" : "text-gray-300 hover:bg-white/5 hover:text-white")
        }
      >
        {item.label}
        {counts[item.href] > 0 && (
          <span className="ml-2 inline-block rounded-full bg-violet-500 px-2 py-0.5 text-xs font-semibold text-white">
            {counts[item.href] > 99 ? "99+" : counts[item.href]}
          </span>
        )}
      </Link>
    );
  });

  return (
    <ProfileContext.Provider value={{ profile, email, setProfile }}>
      <div className="min-h-screen md:flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#0b1020] p-4 md:flex">
          <Link href="/dashboard" className="px-3 py-2 text-xl font-bold tracking-tight">
            Global<span className="text-violet-400">TechMedia</span>
          </Link>
          <Link href="/profile" className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white/5">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500/30 text-sm font-semibold text-violet-200">
                {(profile.full_name || email || "?").charAt(0).toUpperCase()}
              </span>
            )}
            <span className="min-w-0 truncate text-sm text-gray-200">{profile.full_name || email}</span>
          </Link>
          <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">{links}</nav>
          <button
            onClick={handleSignOut}
            className="mt-4 rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/5"
          >
            Sign out
          </button>
        </aside>

        {/* Mobile top bar */}
        <div className="sticky top-0 z-20 border-b border-white/10 bg-[#0b1020] md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/dashboard" className="text-lg font-bold tracking-tight">
              Global<span className="text-violet-400">TechMedia</span>
            </Link>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-sm"
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>
          {menuOpen && (
            <div className="max-h-[70vh] space-y-1 overflow-y-auto border-t border-white/10 p-3">
              {links}
              <button
                onClick={handleSignOut}
                className="mt-2 w-full rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/5"
              >
                Sign out
              </button>
            </div>
          )}
        </div>

        <main className="min-w-0 flex-1 px-6 py-8 md:px-10">
          {profile.suspended && (
            <p className="mb-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">
              Your account is suspended. You can read content, but you cannot post, comment, message, apply or publish. If you think this is a mistake, please contact the GlobalTechMedia team.
            </p>
          )}
          {children}
        </main>
      </div>
    </ProfileContext.Provider>
  );
}