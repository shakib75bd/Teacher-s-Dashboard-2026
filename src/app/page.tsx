import Link from "next/link";
import { BookOpen, ClipboardList, CalendarDays, Bus, ChevronRight, GraduationCap } from "lucide-react";

const sections = [
  { href: "/attendance", icon: ClipboardList, title: "Attendance", description: "Mark daily attendance, view reports and export" },
  { href: "/schedule", icon: CalendarDays, title: "Class Schedule", description: "Weekly timetable and class reminders" },
  { href: "/bus", icon: Bus, title: "Bus Schedule", description: "Bus routes, stops, and timings" },
  { href: "/classes", icon: BookOpen, title: "Classes", description: "Manage students and course materials" },
];

export default function HomePage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      {/* Hero */}
      <div className="bg-gray-900 rounded-2xl px-5 py-6 mb-6 text-white">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center">
            <GraduationCap size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight">Teacher&apos;s Dashboard</h1>
            <p className="text-gray-400 text-xs mt-0.5">Offline-first class management</p>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <Link href="/classes" className="bg-white text-gray-900 text-xs font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
            My Classes
          </Link>
          <Link href="/attendance" className="border border-white/20 text-white text-xs px-4 py-2 rounded-lg hover:bg-white/10 transition-colors">
            Attendance
          </Link>
        </div>
      </div>

      {/* Nav cards */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mb-6">
        {sections.map(({ href, icon: Icon, title, description }, i) => (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-4 px-4 py-3.5 hover:bg-gray-50 active:bg-gray-100 transition-colors ${i > 0 ? "border-t border-gray-100" : ""}`}
          >
            <Icon size={18} className="text-gray-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-base font-medium text-gray-900">{title}</div>
              <div className="text-sm text-gray-500 mt-0.5">{description}</div>
            </div>
            <ChevronRight size={14} className="text-gray-300 shrink-0" />
          </Link>
        ))}
      </div>

      {/* About */}
      <div className="bg-white rounded-xl border border-gray-100 px-5 py-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">About</p>
        <p className="text-sm text-gray-600 leading-relaxed mb-4">
          Teacher&apos;s Dashboard is an offline-first PWA for teachers. All data is stored
          locally on your device — no account or internet required.
        </p>
        <div className="flex flex-wrap gap-2 mb-4">
          {["Offline ready", "PWA installable", "Local-only data", "No login needed"].map((tag) => (
            <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{tag}</span>
          ))}
        </div>
        <div className="border-t border-gray-100 pt-3 flex items-center justify-between">
          <span className="text-sm text-gray-500">Developed by</span>
          <span className="text-sm font-semibold text-gray-900">CSE 12</span>
        </div>
      </div>
    </div>
  );
}
