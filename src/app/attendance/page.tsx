"use client";
import { useState, useEffect } from "react";
import {
  getClasses, getStudentsByClass, getAttendanceByClass, saveAttendance,
  getAttendanceByClassAndDate, Class, Student, AttendanceRecord,
} from "@/lib/db";
import { Download, ChevronDown } from "lucide-react";

type AttendanceStatus = "present" | "absent" | "late";

function toDateString(d: Date) {
  return d.toISOString().split("T")[0];
}

export default function AttendancePage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [date, setDate] = useState(toDateString(new Date()));
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({});
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<"mark" | "report">("mark");
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getClasses().then((cls) => {
      setClasses(cls);
      if (cls.length > 0) setSelectedClass(cls[0]);
    });
  }, []);

  useEffect(() => {
    if (!selectedClass) return;
    setLoading(true);
    Promise.all([
      getStudentsByClass(selectedClass.id),
      getAttendanceByClassAndDate(selectedClass.id, date),
      getAttendanceByClass(selectedClass.id),
    ]).then(([studs, existing, all]) => {
      setStudents(studs.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber)));
      const init: Record<string, AttendanceStatus> = {};
      studs.forEach((s) => { init[s.id] = "present"; });
      existing.forEach((r) => { init[r.studentId] = r.status; });
      setAttendance(init);
      setAllRecords(all);
      setLoading(false);
    });
  }, [selectedClass, date]);

  async function handleSave() {
    if (!selectedClass) return;
    const records = Object.entries(attendance).map(([studentId, status]) => ({ studentId, status }));
    await saveAttendance(selectedClass.id, date, records);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    const all = await getAttendanceByClass(selectedClass.id);
    setAllRecords(all);
  }

  function markAll(status: AttendanceStatus) {
    const updated: Record<string, AttendanceStatus> = {};
    students.forEach((s) => { updated[s.id] = status; });
    setAttendance(updated);
  }

  function buildReport() {
    return students.map((s) => {
      const recs = allRecords.filter((r) => r.studentId === s.id);
      const present = recs.filter((r) => r.status === "present").length;
      const absent = recs.filter((r) => r.status === "absent").length;
      const late = recs.filter((r) => r.status === "late").length;
      const total = recs.length;
      const pct = total > 0 ? Math.round((present / total) * 100) : 0;
      const byDate: Record<string, AttendanceStatus> = {};
      recs.forEach((r) => { byDate[r.date] = r.status; });
      return { student: s, present, absent, late, total, pct, byDate };
    });
  }

  function downloadCSV() {
    if (!selectedClass) return;
    const report = buildReport();
    const dates = [...new Set(allRecords.map((r) => r.date))].sort();
    const header = ["Roll No", "Name", ...dates, "Present", "Absent", "Late", "Attendance %"];
    const rows = report.map((r) => [
      r.student.rollNumber, r.student.name,
      ...dates.map((d) => r.byDate[d] ?? "-"),
      r.present, r.absent, r.late, `${r.pct}%`,
    ]);
    const csv = [header, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_${selectedClass.name.replace(/\s+/g, "_")}_${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const report = buildReport();
  const recentDates = [...new Set(allRecords.map((r) => r.date))].sort().reverse().slice(0, 10);

  const dotColor = (s?: AttendanceStatus) => {
    if (!s) return "bg-gray-100";
    if (s === "present") return "bg-green-500";
    if (s === "absent") return "bg-red-400";
    return "bg-yellow-400";
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-gray-900">Attendance</h1>
        {tab === "report" && (
          <button
            onClick={downloadCSV}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-700 border border-gray-400 px-3 py-1.5 rounded-lg hover:bg-gray-50"
          >
            <Download size={13} /> Export CSV
          </button>
        )}
      </div>

      {classes.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-sm text-gray-400">No classes found</p>
          <p className="text-xs text-gray-400 mt-1">Create a class first to mark attendance</p>
        </div>
      ) : (
        <>
          <div className="relative mb-4">
            <select
              value={selectedClass?.id ?? ""}
              onChange={(e) => setSelectedClass(classes.find((cl) => cl.id === e.target.value) ?? null)}
              className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-base text-gray-900 focus:outline-none focus:border-gray-600 pr-8"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} — {c.subject}</option>
              ))}
            </select>
            <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>

          <div className="flex border-b border-gray-100 mb-4">
            {(["mark", "report"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2.5 text-base font-medium transition-colors border-b-2 -mb-px ${
                  tab === t ? "border-gray-900 text-gray-900" : "border-transparent text-gray-400 hover:text-gray-600"
                }`}
              >
                {t === "mark" ? "Mark" : "Report"}
              </button>
            ))}
          </div>

          {tab === "mark" && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:border-gray-600"
                />
                <div className="flex gap-1">
                  {(["present", "absent", "late"] as AttendanceStatus[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => markAll(s)}
                      className="text-sm px-3 py-1.5 rounded-md border border-gray-400 text-gray-600 font-medium hover:bg-gray-50 capitalize"
                    >
                      All {s[0].toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8 text-sm text-gray-400">Loading...</div>
              ) : students.length === 0 ? (
                <div className="text-center py-8 text-sm text-gray-400">No students in this class</div>
              ) : (
                <>
                  <div className="bg-white rounded-xl border border-gray-100 overflow-hidden mb-4">
                    {students.map((s, i) => {
                      const status = attendance[s.id] ?? "present";
                      return (
                        <div key={s.id} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-gray-100" : ""}`}>
                          <span className="text-sm text-gray-500 min-w-[72px] shrink-0">{s.rollNumber}</span>
                          <span className="flex-1 text-base text-gray-900">{s.name}</span>
                          <div className="flex gap-1">
                            {(["present", "absent", "late"] as AttendanceStatus[]).map((st) => (
                              <button
                                key={st}
                                onClick={() => setAttendance({ ...attendance, [s.id]: st })}
                                className={`w-10 h-10 rounded-lg text-sm font-bold transition-colors ${
                                  status === st
                                    ? st === "present" ? "bg-green-500 text-white"
                                      : st === "absent" ? "bg-red-500 text-white"
                                      : "bg-yellow-400 text-white"
                                    : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                                }`}
                              >
                                {st === "present" ? "P" : st === "absent" ? "A" : "L"}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    onClick={handleSave}
                    className={`w-full py-3.5 rounded-xl text-base font-semibold transition-colors ${saved ? "bg-green-600 text-white" : "bg-gray-900 text-white hover:bg-gray-800"}`}
                  >
                    {saved ? "Saved" : "Save Attendance"}
                  </button>
                </>
              )}
            </div>
          )}

          {tab === "report" && (
            <div>
              {report.length === 0 ? (
                <div className="text-center py-8 text-sm text-gray-400">No records yet</div>
              ) : (
                <>
                  <div className="flex gap-3 mb-4">
                    {[
                      { label: "Avg Attendance", value: `${Math.round(report.reduce((a, r) => a + r.pct, 0) / report.length)}%`, color: "text-green-600" },
                      { label: "Students", value: String(report.length), color: "text-gray-800" },
                      { label: "Sessions", value: String([...new Set(allRecords.map((r) => r.date))].length), color: "text-gray-800" },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="flex-1 bg-white border border-gray-100 rounded-xl p-3 text-center">
                        <div className={`text-xl font-bold ${color}`}>{value}</div>
                        <div className="text-sm text-gray-500 mt-0.5">{label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                    {report.map(({ student, present, absent, late, total, pct, byDate }, i) => (
                      <div key={student.id} className={`px-4 py-3 ${i > 0 ? "border-t border-gray-100" : ""}`}>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-base font-medium text-gray-900">{student.name}</span>
                          <span className="text-sm text-gray-500">{student.rollNumber}</span>
                          <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${pct >= 75 ? "bg-green-50 text-green-600" : pct >= 50 ? "bg-yellow-50 text-yellow-600" : "bg-red-50 text-red-600"}`}>
                            {pct}%
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mb-1.5">
                          <span className="text-xs text-green-600">{present}P</span>
                          <span className="text-xs text-red-500">{absent}A</span>
                          <span className="text-xs text-yellow-500">{late}L</span>
                          <span className="text-xs text-gray-300">/{total}</span>
                        </div>
                        <div className="flex gap-1">
                          {recentDates.map((d) => (
                            <div key={d} title={`${d}: ${byDate[d] ?? "—"}`} className={`w-3 h-3 rounded-sm ${dotColor(byDate[d])}`} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
