"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type Notification = {
  id: string;
  type: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("id, type, message, link, is_read, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      setError("Could not load notifications. Did you run the notifications SQL in Supabase? " + error.message);
    } else {
      setItems(data as Notification[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(id: string) {
    const supabase = createClient();
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  }

  async function markAllRead() {
    setError("");
    const supabase = createClient();
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    if (error) return setError("Could not update: " + error.message);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  async function remove(id: string) {
    const supabase = createClient();
    await supabase.from("notifications").delete().eq("id", id);
    setItems((prev) => prev.filter((n) => n.id !== id));
  }

  const unread = items.filter((n) => !n.is_read).length;

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="mt-1 text-sm text-gray-400">{unread} unread</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setLoading(true); load(); }} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:bg-white/5">
            Refresh
          </button>
          {unread > 0 && (
            <button onClick={markAllRead} className="rounded-lg bg-gradient-to-r from-blue-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
              Mark all read
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}

      <div className="mt-6 space-y-3">
        {loading && (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-32 rounded-2xl" />
            ))}
          </div>
        )}
        {!loading && !error && items.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#111833] p-8 text-center text-gray-400">
            Nothing yet. You will be notified about comments, replies, project requests, applications and more.
          </div>
        )}
        {items.map((n) => (
          <div
            key={n.id}
            className={"rounded-2xl border p-4 " + (n.is_read ? "border-white/10 bg-[#111833]" : "border-violet-400/40 bg-violet-400/10")}
          >
            <p className="text-sm text-white">{n.message}</p>
            <p className="mt-1 text-xs text-gray-400">{new Date(n.created_at).toLocaleString()}</p>
            <div className="mt-3 flex items-center gap-4 text-sm">
              {n.link && (
                <Link href={n.link} onClick={() => !n.is_read && markRead(n.id)} className="text-blue-300 hover:underline">
                  Open
                </Link>
              )}
              {!n.is_read && (
                <button onClick={() => markRead(n.id)} className="text-gray-300 hover:text-white">
                  Mark read
                </button>
              )}
              <button onClick={() => remove(n.id)} className="ml-auto text-red-300 hover:text-red-200">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}