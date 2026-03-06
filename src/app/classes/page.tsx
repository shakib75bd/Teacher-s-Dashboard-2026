"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, BookOpen, Trash2, ChevronRight } from "lucide-react";
import { getClasses, addClass, deleteClass, Class, getStudentsByClass } from "@/lib/db";

export default function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [studentCounts, setStudentCounts] = useState<Record<string, number>>({});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", subject: "", description: "" });
  const [loading, setLoading] = useState(true);

  async function load() {
    const cls = await getClasses();
    setClasses(cls);
    const counts: Record<string, number> = {};
    await Promise.all(
      cls.map(async (c) => {
        const students = await getStudentsByClass(c.id);
        counts[c.id] = students.length;
      })
    );
    setStudentCounts(counts);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.subject.trim()) return;
    await addClass({ name: form.name.trim(), subject: form.subject.trim(), description: form.description.trim() });
    setForm({ name: "", subject: "", description: "" });
    setShowForm(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this class and all its data?")) return;
    await deleteClass(id);
    load();
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Classes</h1>
          <p className="text-sm text-gray-500">{classes.length} class{classes.length !== 1 ? "es" : ""}</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-lg hover:bg-gray-700 transition-colors"
        >
          <Plus size={14} />
          New Class
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-2xl p-4 mb-4">
          <h2 className="font-semibold text-sm text-gray-900 mb-3">Create Class</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Class Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Grade 10 A"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600 focus:ring-1 focus:ring-gray-600"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Subject *</label>
              <input
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. Mathematics"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600 focus:ring-1 focus:ring-gray-600"
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional description..."
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600 focus:ring-1 focus:ring-gray-600 resize-none"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button type="submit" className="flex-1 bg-gray-900 text-white text-base py-2.5 rounded-lg hover:bg-gray-700 transition-colors">
              Create
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="flex-1 border border-gray-400 text-gray-700 text-base py-2.5 rounded-lg hover:bg-gray-50 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400 text-sm">Loading...</div>
      ) : classes.length === 0 ? (
        <div className="text-center py-12">
          <BookOpen size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No classes yet</p>
          <p className="text-xs text-gray-500 mt-1">Create your first class to get started</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          {classes.map((cls, i) => (
            <div key={cls.id} className={`flex items-center gap-3 px-4 py-3.5 ${i > 0 ? "border-t border-gray-100" : ""}`}>
              <Link href={`/classes/${cls.id}`} className="flex-1 min-w-0">
                <div className="font-medium text-base text-gray-900">{cls.name}</div>
                <div className="text-sm text-gray-500 mt-0.5">{cls.subject} · {studentCounts[cls.id] ?? 0} student{(studentCounts[cls.id] ?? 0) !== 1 ? "s" : ""}</div>
              </Link>
              <Link href={`/classes/${cls.id}`} className="text-gray-300 hover:text-gray-500 mr-1">
                <ChevronRight size={15} />
              </Link>
              <button onClick={() => handleDelete(cls.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
