"use client";
import { useState, useEffect } from "react";
import {
  getClasses, getSchedules, addSchedule, deleteSchedule, updateSchedule,
  Class, ScheduleEntry,
} from "@/lib/db";
import { CalendarDays, Plus, Trash2, Bell, Pencil, Check, X, ChevronDown } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const dayOrder = (d: string) => DAYS.indexOf(d);

function formatTime(t: string) {
  const [h, m] = t.split(":");
  const hh = parseInt(h);
  const ampm = hh >= 12 ? "PM" : "AM";
  return `${hh % 12 || 12}:${m} ${ampm}`;
}

export default function SchedulePage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<ScheduleEntry, "id" | "createdAt">>({
    classId: "",
    className: "",
    subject: "",
    day: "Monday",
    startTime: "08:00",
    endTime: "09:00",
    room: "",
    reminder: false,
    reminderMinutes: 15,
  });
  const [notifGranted, setNotifGranted] = useState(false);

  async function load() {
    const [cls, schs] = await Promise.all([getClasses(), getSchedules()]);
    setClasses(cls);
    setSchedules(schs);
    if (cls.length > 0 && !form.classId) {
      setForm((f) => ({ ...f, classId: cls[0].id, className: cls[0].name, subject: cls[0].subject }));
    }
  }

  useEffect(() => {
    load();
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifGranted(Notification.permission === "granted");
    }
  }, []);

  async function requestNotifPermission() {
    if ("Notification" in window) {
      const p = await Notification.requestPermission();
      setNotifGranted(p === "granted");
    }
  }

  function scheduleReminder(entry: ScheduleEntry) {
    if (!entry.reminder || !notifGranted) return;
    const today = new Date();
    const todayDay = DAYS[today.getDay() === 0 ? 6 : today.getDay() - 1];
    if (todayDay !== entry.day) return;
    const [h, m] = entry.startTime.split(":").map(Number);
    const classTime = new Date();
    classTime.setHours(h, m, 0, 0);
    const reminderTime = new Date(classTime.getTime() - entry.reminderMinutes * 60 * 1000);
    const delay = reminderTime.getTime() - Date.now();
    if (delay > 0) {
      setTimeout(() => {
        new Notification(`Class reminder: ${entry.className}`, {
          body: `${entry.subject} starts in ${entry.reminderMinutes} min at ${formatTime(entry.startTime)}${entry.room ? ` — ${entry.room}` : ""}`,
          icon: "/icons/icon-192.png",
        });
      }, delay);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.classId || !form.day || !form.startTime || !form.endTime) return;
    const selectedClass = classes.find((c) => c.id === form.classId);
    const data = { ...form, className: selectedClass?.name ?? "", subject: selectedClass?.subject ?? "" };
    if (editingId) {
      await updateSchedule(editingId, data);
      setEditingId(null);
    } else {
      const entry = await addSchedule(data);
      scheduleReminder(entry);
    }
    setShowForm(false);
    const schs = await getSchedules();
    setSchedules(schs);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this schedule entry?")) return;
    await deleteSchedule(id);
    setSchedules(await getSchedules());
  }

  function startEdit(s: ScheduleEntry) {
    setForm({ classId: s.classId, className: s.className, subject: s.subject, day: s.day, startTime: s.startTime, endTime: s.endTime, room: s.room ?? "", reminder: s.reminder, reminderMinutes: s.reminderMinutes });
    setEditingId(s.id);
    setShowForm(true);
  }

  // Group by day
  const byDay = DAYS.map((day) => ({
    day,
    entries: schedules.filter((s) => s.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime)),
  })).filter((g) => g.entries.length > 0).sort((a, b) => dayOrder(a.day) - dayOrder(b.day));

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Class Schedule</h1>
          <p className="text-xs text-gray-500">Timetable & reminders</p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); }}
          className="flex items-center gap-1.5 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-lg hover:bg-gray-700 transition-colors"
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {/* Notification permission */}
      {!notifGranted && typeof window !== "undefined" && "Notification" in window && (
        <button
          onClick={requestNotifPermission}
          className="w-full flex items-center gap-2 bg-gray-100 text-gray-600 text-xs px-3 py-2.5 rounded-xl mb-4 hover:bg-gray-200 transition-colors"
        >
          <Bell size={13} /> Enable notifications for class reminders
        </button>
      )}

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-4 mb-4">
          <h2 className="font-semibold text-sm text-gray-900 mb-3">{editingId ? "Edit" : "Add"} Schedule</h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">Class *</label>
              {classes.length === 0 ? (
                <p className="text-xs text-gray-500">No classes found. Create a class first.</p>
              ) : (
                <div className="relative">
                  <select
                    value={form.classId}
                    onChange={(e) => {
                      const c = classes.find((cl) => cl.id === e.target.value);
                      setForm({ ...form, classId: e.target.value, className: c?.name ?? "", subject: c?.subject ?? "" });
                    }}
                    className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-gray-600 pr-8"
                    required
                  >
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.subject}</option>)}
                  </select>
                  <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">Day *</label>
              <div className="relative">
                <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-gray-600 pr-8">
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Start *</label>
                <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">End *</label>
                <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">Room</label>
              <input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="e.g. Room 101" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" />
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.reminder} onChange={(e) => setForm({ ...form, reminder: e.target.checked })} className="w-4 h-4 accent-gray-800" />
                <span className="text-xs font-medium text-gray-700">Set reminder</span>
              </label>
              {form.reminder && (
                <select value={form.reminderMinutes} onChange={(e) => setForm({ ...form, reminderMinutes: Number(e.target.value) })} className="border border-gray-300 rounded-lg px-2 py-1 text-xs text-gray-900 bg-white focus:outline-none focus:border-gray-600">
                  {[5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m} min before</option>)}
                </select>
              )}
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button type="submit" className="flex-1 flex items-center justify-center gap-1 bg-gray-900 text-white text-base py-2.5 rounded-lg hover:bg-gray-700 transition-colors">
              <Check size={14} /> {editingId ? "Save" : "Add"}
            </button>
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="flex-1 flex items-center justify-center gap-1 border border-gray-400 text-gray-700 text-base py-2.5 rounded-lg hover:bg-gray-50 transition-colors">
              <X size={14} /> Cancel
            </button>
          </div>
        </form>
      )}

      {/* Schedule by day */}
      {schedules.length === 0 && !showForm ? (
        <div className="text-center py-12">
          <CalendarDays size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No schedule yet</p>
          <p className="text-xs text-gray-500 mt-1">Add your class timetable</p>
        </div>
      ) : (
        <div className="space-y-5">
          {byDay.map(({ day, entries }) => (
            <div key={day}>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">{day}</h3>
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                {entries.map((s, i) => (
                  <div key={s.id} className={`flex items-start gap-3 px-4 py-3 ${i > 0 ? "border-t border-gray-100" : ""}`}>
                    <div className="text-center min-w-[48px]">
                      <div className="text-sm font-bold text-gray-900">{formatTime(s.startTime)}</div>
                      <div className="text-sm text-gray-500">{formatTime(s.endTime)}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-base font-medium text-gray-900">{s.className}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {s.room && <span className="text-xs text-gray-500">{s.room}</span>}
                        {s.reminder ? (
                          <span className="flex items-center gap-0.5 text-xs text-gray-400">
                            <Bell size={10} /> {s.reminderMinutes}m
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <button onClick={() => startEdit(s)} className="text-gray-400 hover:text-gray-700 p-1"><Pencil size={13} /></button>
                    <button onClick={() => handleDelete(s.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={13} /></button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
