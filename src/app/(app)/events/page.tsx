"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useProfile } from "@/lib/profile-context";

const eventTypes = [
  { value: "hackathon", label: "AI hackathon" },
  { value: "coding_competition", label: "Coding competition" },
  { value: "robotics_competition", label: "Robotics competition" },
  { value: "conference", label: "Developer conference" },
  { value: "workshop", label: "Technical workshop" },
  { value: "college_event", label: "College event" },
  { value: "research_event", label: "Research event" },
  { value: "startup_challenge", label: "Startup innovation challenge" },
  { value: "online_program", label: "Online technology program" },
];

const canPublish = ["company", "college", "mentor", "developer", "admin"];

type EventRow = {
  id: string;
  organizer_id: string;
  title: string;
  description: string;
  event_type: string;
  format: string;
  location: string | null;
  start_date: string;
  end_date: string | null;
  registration_deadline: string | null;
  eligibility: string | null;
  team_requirements: string | null;
  rules: string | null;
  registration_link: string | null;
  prizes: string | null;
  contact: string | null;
  verified: boolean;
  profiles: { full_name: string | null; username: string | null; role: string } | null;
  event_registrations: { user_id: string }[];
  event_saves: { user_id: string }[];
};

const typeLabel = (v: string) => eventTypes.find((t) => t.value === v)?.label ?? v;
const when = (d: string) => new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

function validUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function EventsPage() {
  const { profile } = useProfile();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [upcomingOnly, setUpcomingOnly] = useState(true);
  const [savedOnly, setSavedOnly] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [f, setF] = useState({
    title: "", description: "", event_type: "hackathon", format: "online", location: "",
    start: "", end: "", deadline: "", eligibility: "", team: "", rules: "", link: "", prizes: "", contact: "",
  });
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    setLoadError("");
    const { data, error } = await supabase
      .from("events")
      .select(
        "id, organizer_id, title, description, event_type, format, location, start_date, end_date, registration_deadline, eligibility, team_requirements, rules, registration_link, prizes, contact, verified, profiles!events_organizer_id_fkey(full_name, username, role), event_registrations(user_id), event_saves(user_id)"
      )
      .order("start_date", { ascending: true })
      .limit(200);
    if (error) {
      setLoadError("Could not load events. Did you run the events SQL in Supabase? " + error.message);
    } else {
      setEvents(data as unknown as EventRow[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function set(key: string, value: string) {
    setF((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    const title = f.title.trim();
    const description = f.description.trim();
    if (title.length < 5 || title.length > 120) return setFormError("Title must be 5 to 120 characters.");
    if (description.length < 20 || description.length > 3000) return setFormError("Description must be 20 to 3000 characters.");
    if (!f.start) return setFormError("Please choose a start date and time.");
    const start = new Date(f.start);
    const end = f.end ? new Date(f.end) : null;
    const deadline = f.deadline ? new Date(f.deadline) : null;
    if (end && end < start) return setFormError("The end date must be after the start date.");
    if (deadline && deadline > start) return setFormError("The registration deadline must be before the start date.");
    if (f.format !== "online" && !f.location.trim()) return setFormError("Please add a location for offline or hybrid events.");
    if (f.link.trim() && !validUrl(f.link.trim())) return setFormError("Registration link must start with http:// or https://");
    if (!f.contact.trim()) return setFormError("Please add contact details so participants can reach you.");

    setCreating(true);
    const supabase = createClient();
    const { error } = await supabase.from("events").insert({
      organizer_id: profile.id,
      title,
      description,
      event_type: f.event_type,
      format: f.format,
      location: f.location.trim() || null,
      start_date: start.toISOString(),
      end_date: end ? end.toISOString() : null,
      registration_deadline: deadline ? deadline.toISOString() : null,
      eligibility: f.eligibility.trim() || null,
      team_requirements: f.team.trim() || null,
      rules: f.rules.trim() || null,
      registration_link: f.link.trim() || null,
      prizes: f.prizes.trim() || null,
      contact: f.contact.trim(),
    });
    setCreating(false);
    if (error) return setFormError("Could not publish: " + error.message);
    setF({ title: "", description: "", event_type: "hackathon", format: "online", location: "", start: "", end: "", deadline: "", eligibility: "", team: "", rules: "", link: "", prizes: "", contact: "" });
    setShowForm(false);
    await load();
  }

  async function toggleRegister(ev: EventRow) {
    setActionError("");
    const supabase = createClient();
    const registered = ev.event_registrations.some((r) => r.user_id === profile.id);
    const result = registered
      ? await supabase.from("event_registrations").delete().eq("event_id", ev.id).eq("user_id", profile.id)
      : await supabase.from("event_registrations").insert({ event_id: ev.id, user_id: profile.id });
    if (result.error) {
      setActionError("Registration failed. The deadline may have passed. " + result.error.message);
      return;
    }
    await load();
  }

  async function toggleSave(ev: EventRow) {
    const supabase = createClient();
    const saved = ev.event_saves.some((s) => s.user_id === profile.id);
    if (saved) await supabase.from("event_saves").delete().eq("event_id", ev.id).eq("user_id", profile.id);
    else await supabase.from("event_saves").insert({ event_id: ev.id, user_id: profile.id });
    await load();
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this event?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) return setActionError("Could not delete: " + error.message);
    await load();
  }

  const now = Date.now();
  const term = search.trim().toLowerCase();
  const shown = events.filter((ev) => {
    if (typeFilter && ev.event_type !== typeFilter) return false;
    if (upcomingOnly && new Date(ev.end_date ?? ev.start_date).getTime() < now) return false;
    if (savedOnly && !ev.event_saves.some((s) => s.user_id === profile.id)) return false;
    if (term && !(ev.title.toLowerCase().includes(term) || ev.description.toLowerCase().includes(term))) return false;
    return true;
  });

  const input =
    "w-full rounded-lg border border-white/10 bg-[#0b1020] px-3 py-2 text-white outline-none focus:border-violet-400";

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Hackathons &amp; Events</h1>
          <p className="mt-1 text-sm text-gray-400">Technology events, competitions and workshops.</p>
          <a href="/events/calendar" className="mt-2 inline-block text-sm text-violet-300 hover:underline">Open calendar view</a>
        </div>
        {canPublish.includes(profile.role) && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="shrink-0 rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            {showForm ? "Close" : "Publish event"}
          </button>
        )}
      </div>

      {!canPublish.includes(profile.role) && (
        <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
          Events are published by companies, colleges, mentors and developers. You can discover, save and register.
        </p>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-[#111833] p-5">
          <p className="text-xs text-gray-400">
            Only publish real events you organize. New events are shown as &quot;Not verified&quot; until reviewed.
          </p>
          <input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Event title" className={input} />
          <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={4} placeholder="Describe the event" className={input} />
          <div className="grid gap-3 sm:grid-cols-2">
            <select value={f.event_type} onChange={(e) => set("event_type", e.target.value)} className={input}>
              {eventTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <select value={f.format} onChange={(e) => set("format", e.target.value)} className={input}>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          {f.format !== "online" && (
            <input value={f.location} onChange={(e) => set("location", e.target.value)} placeholder="Location" className={input} />
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs text-gray-400">Start
              <input type="datetime-local" value={f.start} onChange={(e) => set("start", e.target.value)} className={input} />
            </label>
            <label className="text-xs text-gray-400">End (optional)
              <input type="datetime-local" value={f.end} onChange={(e) => set("end", e.target.value)} className={input} />
            </label>
            <label className="text-xs text-gray-400">Registration deadline (optional)
              <input type="datetime-local" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} className={input} />
            </label>
          </div>
          <input value={f.eligibility} onChange={(e) => set("eligibility", e.target.value)} placeholder="Eligibility (optional)" className={input} />
          <input value={f.team} onChange={(e) => set("team", e.target.value)} placeholder="Team requirements (optional)" className={input} />
          <textarea value={f.rules} onChange={(e) => set("rules", e.target.value)} rows={2} placeholder="Event rules (optional)" className={input} />
          <input value={f.prizes} onChange={(e) => set("prizes", e.target.value)} placeholder="Prizes, only if confirmed (optional)" className={input} />
          <input value={f.link} onChange={(e) => set("link", e.target.value)} placeholder="Registration link (optional)" className={input} />
          <input value={f.contact} onChange={(e) => set("contact", e.target.value)} placeholder="Contact details (email or phone)" className={input} />
          {formError && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{formError}</p>}
          <button type="submit" disabled={creating} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {creating ? "Publishing..." : "Publish event"}
          </button>
        </form>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} maxLength={100} placeholder="Search events..." className={input} />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={input}>
          <option value="">All event types</option>
          {eventTypes.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-300">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={upcomingOnly} onChange={(e) => setUpcomingOnly(e.target.checked)} /> Upcoming only
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={savedOnly} onChange={(e) => setSavedOnly(e.target.checked)} /> Saved events
        </label>
      </div>

      {loadError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{loadError}</p>}
      {actionError && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{actionError}</p>}

      <div className="mt-6 space-y-4">
        {loading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-32 rounded-2xl" />
            ))}
          </div>
        )}
        {!loading && !loadError && shown.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            No events found. Events appear here when organizers publish them.
          </div>
        )}
        {shown.map((ev) => {
          const registered = ev.event_registrations.some((r) => r.user_id === profile.id);
          const saved = ev.event_saves.some((s) => s.user_id === profile.id);
          const isOwner = ev.organizer_id === profile.id;
          const closed = ev.registration_deadline ? new Date(ev.registration_deadline).getTime() < now : false;
          return (
            <article key={ev.id} className="rounded-2xl border border-white/10 bg-[#111833] p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-violet-300">{typeLabel(ev.event_type)}</span>
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-gray-400">{ev.format}</span>
                <span className={"rounded-full border px-2 py-0.5 " + (ev.verified ? "border-green-400/30 bg-green-400/10 text-green-300" : "border-white/10 text-gray-500")}>
                  {ev.verified ? "Verified event" : "Not verified"}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-white">{ev.title}</h2>
              <p className="mt-1 text-xs text-gray-400">
                Organizer: {ev.profiles?.full_name || ev.profiles?.username || "Member"} ({ev.profiles?.role ?? "member"} account)
              </p>
              <p className="mt-2 text-sm text-blue-300">
                {when(ev.start_date)}{ev.end_date ? " to " + when(ev.end_date) : ""}
              </p>
              {ev.location && <p className="text-sm text-gray-400">Location: {ev.location}</p>}
              {ev.registration_deadline && (
                <p className="text-sm text-gray-400">Register by: {when(ev.registration_deadline)}{closed ? " (closed)" : ""}</p>
              )}
              <p className="mt-3 whitespace-pre-wrap text-sm text-gray-300">{ev.description}</p>
              <div className="mt-3 space-y-1 text-sm text-gray-400">
                {ev.eligibility && <p>Eligibility: {ev.eligibility}</p>}
                {ev.team_requirements && <p>Teams: {ev.team_requirements}</p>}
                {ev.rules && <p className="whitespace-pre-wrap">Rules: {ev.rules}</p>}
                {ev.prizes && <p>Prizes: {ev.prizes}</p>}
                {ev.contact && <p>Contact: {ev.contact}</p>}
                {ev.registration_link && (
                  <p>
                    Organizer link:{" "}
                    <a href={ev.registration_link} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-blue-300 hover:underline">
                      {ev.registration_link}
                    </a>
                  </p>
                )}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                {!isOwner && (
                  <button
                    onClick={() => toggleRegister(ev)}
                    disabled={closed && !registered}
                    className={"rounded-lg px-4 py-1.5 disabled:opacity-40 " + (registered ? "border border-violet-400 text-violet-300" : "bg-gradient-to-r from-blue-500 to-violet-500 font-semibold text-white")}
                  >
                    {registered ? "Registered (cancel)" : closed ? "Registration closed" : "Register"}
                  </button>
                )}
                <button onClick={() => toggleSave(ev)} className={saved ? "text-blue-300" : "text-gray-400 hover:text-white"}>
                  {saved ? "Saved" : "Save"}
                </button>
                {isOwner && (
                  <>
                    <span className="text-gray-400">{ev.event_registrations.length} registered</span>
                    <button onClick={() => remove(ev.id)} className="ml-auto text-red-300 hover:text-red-200">Delete</button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}