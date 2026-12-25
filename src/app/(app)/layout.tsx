"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  House, Newspaper, Search, Building2, FolderKanban, CalendarDays, Briefcase, GraduationCap,
  Users, MessageCircle, Bell, User, Settings, Trophy, Sparkles, Shield, Menu, X, LogOut, Landmark, UserCheck, Hash, Bookmark, Activity, Moon, Sun,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { ProfileContext, Profile } from "@/lib/profile-context";
import { navItems } from "@/lib/nav";
import TermsGate from "@/components/TermsGate";
import RightRail from "@/components/RightRail";
import Avatar from "@/components/Avatar";
import Logo from "@/components/Logo";

const icons: Record<string, LucideIcon> = {
  "/dashboard": House,
  "/feed": Newspaper,
  "/explore": Search,
  "/topics": Hash,
  "/companies": Building2,
  "/challenges": Trophy,
  "/projects": FolderKanban,
  "/events": CalendarDays,
  "/jobs": Briefcase,
  "/learning": GraduationCap,
  "/assistant": Sparkles,
  "/community": Users,
  "/following": Users,
  "/messages": MessageCircle,
  "/notifications": Bell,
  "/profile": User,
  "/settings": Settings,
  "/admin": Shield,
  "/colleges": Landmark,
  "/mentors": UserCheck,
  "/saved": Bookmark,
};

const tabs = ["/dashboard", "/feed", "/projects", "/events", "/jobs", "/community"];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [dark, setDark] = useState(false);
  const [accent, setAccent] = useState("blue");

  useEffect(() => {
    try {
      const a = localStorage.getItem("gtm-accent");
      if (a && ["blue", "violet", "green", "orange"].includes(a)) setAccent(a);
    } catch {}
  }, []);

  function chooseAccent(a: string) {
    setAccent(a);
    try {
      localStorage.setItem("gtm-accent", a);
    } catch {}
  }

  useEffect(() => {
    try {
      if (localStorage.getItem("gtm-theme") === "dark") setDark(true);
    } catch {}
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem("gtm-theme", next ? "dark" : "light");
    } catch {}
  }

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace("/login");
        return;
      }
      setEmail(userData.user.email ?? "");
      const cols = "id, role, full_name, username, bio, avatar_url";
      const first = await supabase.from("profiles").select(cols + ", suspended").eq("id", userData.user.id).single();
      let row: unknown = first.data;
      let failed = first.error !== null;
      if (failed) {
        const retry = await supabase.from("profiles").select(cols).eq("id", userData.user.id).single();
        row = retry.data;
        failed = retry.error !== null;
      }
      if (failed || !row) {
        setStatus("error");
        return;
      }
      setProfile(row as Profile);
      setStatus("ready");
    }
    load();
  }, [router]);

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

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (status === "loading") {
    return <main className="flex min-h-screen items-center justify-center bg-[#f0f2f5] text-[#65676b]">Loading...</main>;
  }

  if (status === "error" || !profile) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f0f2f5] text-[#3a3b3c]">
        <p>We could not load your profile. Make sure the database setup (SQL) was run.</p>
        <button onClick={handleSignOut} className="rounded-lg border border-[#ced0d4] bg-white px-4 py-2 hover:bg-[#e4e6eb]">
          Sign out
        </button>
      </main>
    );
  }

  const allItems = profile.role === "admin" ? [...navItems, { href: "/admin", label: "Admin" }] : navItems;
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const labelFor = (href: string) => allItems.find((i) => i.href === href)?.label ?? href;

  const badge = (href: string) =>
    counts[href] > 0 ? (
      <span className="ml-auto rounded-full bg-[#e41e3f] px-2 py-0.5 text-xs font-semibold text-[#ffffff]">
        {counts[href] > 99 ? "99+" : counts[href]}
      </span>
    ) : null;

  const sideLinks = allItems.map((item) => {
    const Icon = icons[item.href] ?? House;
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMenuOpen(false)}
        className={"flex items-center gap-3 rounded-lg px-2 py-2 text-sm " + (active ? "bg-[#e7f3ff] font-medium text-[#1877f2]" : "text-[#050505] hover:bg-[#e4e6eb]")}
      >
        <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full " + (active ? "bg-[#1877f2] text-[#ffffff]" : "bg-[#e4e6eb] text-[#050505]")}>
          <Icon size={18} />
        </span>
        <span className="truncate">{item.label}</span>
        {badge(item.href)}
      </Link>
    );
  });

  const mobileHidden = new Set([...tabs, "/messages", "/notifications", "/profile", "/settings"]);
  const mobileLinks = sideLinks.filter((el) => !mobileHidden.has(String(el.key)));

  const iconButton = (href: string, label: string) => {
    const Icon = icons[href];
    return (
      <Link
        href={href}
        title={label}
        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#e4e6eb] text-[#050505] hover:bg-[#d8dadf]"
      >
        <Icon size={20} />
        {counts[href] > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-[#e41e3f] px-1.5 text-[11px] font-semibold text-[#ffffff]">
            {counts[href] > 99 ? "99+" : counts[href]}
          </span>
        )}
      </Link>
    );
  };

  return (
    <ProfileContext.Provider value={{ profile, email, setProfile }}>
      <TermsGate />
      <div className={"fb-app min-h-screen" + (dark ? " fb-dark" : "") + (accent !== "blue" ? " accent-" + accent : "")}>
        <header className="sticky top-0 z-30 bg-white shadow-sm">
          <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-3 px-3">
            <button
              onClick={() => { setMenuOpen(!menuOpen); setAccountOpen(false); }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e4e6eb] text-[#050505] lg:hidden"
              aria-label="Menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link href="/dashboard" className="shrink-0" aria-label="GlobalTechMedia home"><Logo size={30} tone="app" textClass="text-base sm:text-xl" /></Link>
            <Link href="/explore" className="hidden h-10 w-64 items-center gap-2 rounded-full bg-[#f0f2f5] px-4 text-sm text-[#65676b] hover:bg-[#e4e6eb] sm:flex">
              <Search size={16} /> Search GlobalTechMedia
            </Link>
            <nav className="mx-auto hidden h-full items-center md:flex">
              {tabs.map((href) => {
                const Icon = icons[href];
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    title={labelFor(href)}
                    className={"flex h-full w-16 items-center justify-center border-b-[3px] " + (active ? "border-[#1877f2] text-[#1877f2]" : "border-transparent text-[#65676b] hover:bg-[#f0f2f5]")}
                  >
                    <Icon size={24} />
                  </Link>
                );
              })}
            </nav>
            <div className="relative ml-auto flex items-center gap-2">
              <Link href="/explore" title="Search" className="hidden h-10 w-10 items-center justify-center rounded-full bg-[#e4e6eb] text-[#050505]">
                <Search size={20} />
              </Link>
              {iconButton("/messages", "Messages")}
              {iconButton("/notifications", "Notifications")}
              <button onClick={() => { setAccountOpen(!accountOpen); setMenuOpen(false); }} className="rounded-full" aria-label="Account">
                <Avatar url={profile.avatar_url} name={profile.full_name || email} size={40} />
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-12 z-40 w-64 rounded-xl border border-[#ced0d4] bg-white p-2 shadow-xl">
                  <Link href={"/members/" + profile.id} onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-lg p-2 hover:bg-[#f0f2f5]">
                    <Avatar url={profile.avatar_url} name={profile.full_name || email} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-[#050505]">{profile.full_name || email}</span>
                      <span className="block text-xs text-[#65676b]">View profile</span>
                    </span>
                  </Link>
                  <Link href="/settings" onClick={() => setAccountOpen(false)} className="mt-1 flex items-center gap-3 rounded-lg p-2 text-sm text-[#050505] hover:bg-[#f0f2f5]">
                    <Settings size={18} /> Settings
                  </Link>
                  {profile.role === "admin" && (
                    <Link href="/health" onClick={() => setAccountOpen(false)} className="mt-1 flex items-center gap-3 rounded-lg p-2 text-sm text-[#050505] hover:bg-[#f0f2f5]">
                      <Activity size={18} /> Health check
                    </Link>
                  )}
                  <div className="mt-1 flex items-center gap-2 rounded-lg p-2">
                    <span className="text-sm text-[#050505]">Color</span>
                    {[["blue", "#1877f2"], ["violet", "#7c3aed"], ["green", "#16a34a"], ["orange", "#ea580c"]].map(([key, hex]) => (
                      <button
                        key={key}
                        onClick={() => chooseAccent(key)}
                        aria-label={key + " theme"}
                        title={key}
                        className={"h-6 w-6 rounded-full " + (accent === key ? "ring-2 ring-[#050505] ring-offset-2" : "")}
                        style={{ background: hex }}
                      />
                    ))}
                  </div>
                  <button onClick={toggleTheme} className="mt-1 flex w-full items-center gap-3 rounded-lg p-2 text-sm text-[#050505] hover:bg-[#f0f2f5]">
                    {dark ? <Sun size={18} /> : <Moon size={18} />} {dark ? "Light mode" : "Dark mode"}
                  </button>
                  <button onClick={handleSignOut} className="mt-1 flex w-full items-center gap-3 rounded-lg p-2 text-sm text-[#050505] hover:bg-[#f0f2f5]">
                    <LogOut size={18} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
          {menuOpen && (
            <div className="absolute inset-x-0 top-full z-20 max-h-[75vh] space-y-1 overflow-y-auto bg-white p-2 shadow-md lg:hidden">{mobileLinks}
            </div>
          )}
        </header>

        <div className="mx-auto flex max-w-[1500px]">
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 overflow-y-auto p-3 lg:block">
            <Link href={"/members/" + profile.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-[#e4e6eb]">
              <Avatar url={profile.avatar_url} name={profile.full_name || email} size={36} />
              <span className="truncate font-medium text-[#050505]">{profile.full_name || email}</span>
            </Link>
            <nav className="mt-2 space-y-0.5">{sideLinks}</nav>
          </aside>

          <main className="min-w-0 flex-1 px-4 pb-24 pt-6 md:pb-6">
            <div className="mx-auto max-w-3xl">
              {profile.suspended && (
                <p className="mb-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-200">
                  Your account is suspended. You can read content, but you cannot post, comment, message, apply or publish. If you think this is a mistake, please contact the GlobalTechMedia team.
                </p>
              )}
              {children}
            </div>
          </main>

          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-80 shrink-0 overflow-y-auto p-3 xl:block">
            <RightRail />
          </aside>
        </div>
      </div>
    <nav data-mobile-nav="true" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[#ced0d4] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {tabs.map((href) => {
          const Icon = icons[href];
          const active = isActive(href);
          const short: Record<string, string> = {
            "/dashboard": "Home",
            "/feed": "Feed",
            "/projects": "Projects",
            "/events": "Events",
            "/jobs": "Jobs",
            "/community": "Community",
          };
          return (
            <Link
              key={href}
              href={href}
              className={"flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] " + (active ? "text-[#1877f2]" : "text-[#65676b]")}
            >
              <Icon size={22} />
              <span>{short[href] ?? labelFor(href)}</span>
            </Link>
          );
        })}
      </nav>
    </ProfileContext.Provider>
  );
}