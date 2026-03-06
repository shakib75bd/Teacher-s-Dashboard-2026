"use client";
import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import {
  Users, BookOpen, Plus, Trash2, ArrowLeft, FileText, Link2, StickyNote, Pencil, Check, X
} from "lucide-react";
import {
  Class, Student, CourseMaterial,
  getClasses, updateClass,
  getStudentsByClass, addStudent, updateStudent, deleteStudent,
  getMaterialsByClass, addMaterial, deleteMaterial,
} from "@/lib/db";
import Link from "next/link";

type Tab = "students" | "materials";

export default function ClassDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [cls, setCls] = useState<Class | null>(null);
  const [tab, setTab] = useState<Tab>("students");

  // Students
  const [students, setStudents] = useState<Student[]>([]);
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [studentForm, setStudentForm] = useState({ name: "", rollNumber: "", email: "", phone: "" });
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Materials
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [materialForm, setMaterialForm] = useState({ title: "", description: "", fileType: "note" as CourseMaterial["fileType"], content: "" });

  // Class name edit
  const [editingClass, setEditingClass] = useState(false);
  const [classForm, setClassForm] = useState({ name: "", subject: "", description: "" });

  async function load() {
    const classes = await getClasses();
    const found = classes.find((c) => c.id === id) ?? null;
    if (!found) { router.push("/classes"); return; }
    setCls(found);
    setClassForm({ name: found.name, subject: found.subject, description: found.description ?? "" });
    setStudents(await getStudentsByClass(id));
    setMaterials(await getMaterialsByClass(id));
  }

  useEffect(() => { load(); }, [id]);

  async function handleSaveClass(e: React.FormEvent) {
    e.preventDefault();
    await updateClass(id, { name: classForm.name, subject: classForm.subject, description: classForm.description });
    setEditingClass(false);
    load();
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!studentForm.name.trim() || !studentForm.rollNumber.trim()) return;
    await addStudent({ classId: id, name: studentForm.name.trim(), rollNumber: studentForm.rollNumber.trim(), email: studentForm.email.trim(), phone: studentForm.phone.trim() });
    setStudentForm({ name: "", rollNumber: "", email: "", phone: "" });
    setShowStudentForm(false);
    setStudents(await getStudentsByClass(id));
  }

  async function handleEditStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStudent) return;
    await updateStudent(editingStudent.id, { name: editingStudent.name, rollNumber: editingStudent.rollNumber, email: editingStudent.email, phone: editingStudent.phone });
    setEditingStudent(null);
    setStudents(await getStudentsByClass(id));
  }

  async function handleDeleteStudent(sid: string) {
    if (!confirm("Remove this student?")) return;
    await deleteStudent(sid);
    setStudents(await getStudentsByClass(id));
  }

  async function handleAddMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!materialForm.title.trim() || !materialForm.content.trim()) return;
    await addMaterial({ classId: id, title: materialForm.title.trim(), description: materialForm.description.trim(), fileType: materialForm.fileType, content: materialForm.content.trim() });
    setMaterialForm({ title: "", description: "", fileType: "note", content: "" });
    setShowMaterialForm(false);
    setMaterials(await getMaterialsByClass(id));
  }

  async function handleDeleteMaterial(mid: string) {
    if (!confirm("Delete this material?")) return;
    await deleteMaterial(mid);
    setMaterials(await getMaterialsByClass(id));
  }

  const materialIcon = (type: CourseMaterial["fileType"]) => {
    if (type === "link") return <Link2 size={14} className="text-gray-500" />;
    if (type === "file") return <FileText size={14} className="text-gray-500" />;
    return <StickyNote size={14} className="text-gray-500" />;
  };

  if (!cls) return <div className="text-center py-20 text-gray-400 text-sm">Loading...</div>;

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-start gap-3 mb-5">
        <Link href="/classes" className="mt-0.5 text-gray-400 hover:text-gray-700">
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1">
          {editingClass ? (
            <form onSubmit={handleSaveClass} className="space-y-2">
              <input value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-gray-900 bg-white focus:outline-none focus:border-gray-600" required />
              <input value={classForm.subject} onChange={(e) => setClassForm({ ...classForm, subject: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" placeholder="Subject" required />
              <input value={classForm.description} onChange={(e) => setClassForm({ ...classForm, description: e.target.value })} className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" placeholder="Description" />
              <div className="flex gap-2">
                <button type="submit" className="flex items-center gap-1 text-xs bg-gray-900 text-white px-3 py-1.5 rounded-lg"><Check size={12} /> Save</button>
                <button type="button" onClick={() => setEditingClass(false)} className="flex items-center gap-1 text-xs border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg"><X size={12} /> Cancel</button>
              </div>
            </form>
          ) : (
            <div className="flex items-start gap-2">
              <div>
                <h1 className="text-xl font-bold text-gray-900">{cls.name}</h1>
                <p className="text-sm text-gray-600">{cls.subject}</p>
                {cls.description && <p className="text-xs text-gray-500 mt-0.5">{cls.description}</p>}
              </div>
              <button onClick={() => setEditingClass(true)} className="ml-auto text-gray-400 hover:text-gray-700 mt-0.5">
                <Pencil size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-100 mb-4">
        {(["students", "materials"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-base font-medium transition-colors border-b-2 -mb-px ${
              tab === t ? "border-gray-900 text-gray-900" : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            {t === "students" ? `Students (${students.length})` : `Materials (${materials.length})`}
          </button>
        ))}
      </div>

      {/* Students Tab */}
      {tab === "students" && (
        <div>
          <div className="flex justify-end mb-3">
            <button onClick={() => setShowStudentForm(!showStudentForm)} className="flex items-center gap-1.5 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-lg hover:bg-gray-700 transition-colors">
              <Plus size={13} /> Add Student
            </button>
          </div>

          {showStudentForm && (
            <form onSubmit={handleAddStudent} className="bg-white border border-gray-200 rounded-2xl p-4 mb-3">
              <h3 className="font-semibold text-sm text-gray-900 mb-3">New Student</h3>
              <div className="space-y-2.5">
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Full Name *</label>
                  <input value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} placeholder="Student name" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Roll Number *</label>
                  <input value={studentForm.rollNumber} onChange={(e) => setStudentForm({ ...studentForm, rollNumber: e.target.value })} placeholder="e.g. 001" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Email</label>
                  <input type="email" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} placeholder="Optional" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Phone</label>
                  <input value={studentForm.phone} onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })} placeholder="Optional" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" />
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button type="submit" className="flex-1 bg-gray-900 text-white text-base py-2.5 rounded-lg hover:bg-gray-700 transition-colors">Add</button>
                <button type="button" onClick={() => setShowStudentForm(false)} className="flex-1 border border-gray-400 text-gray-700 text-base py-2.5 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
              </div>
            </form>
          )}

          {editingStudent && (
            <form onSubmit={handleEditStudent} className="bg-white border border-gray-300 rounded-2xl p-4 mb-3">
              <h3 className="font-semibold text-sm text-gray-900 mb-3">Edit Student</h3>
              <div className="space-y-2.5">
                <input value={editingStudent.name} onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })} placeholder="Full Name" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
                <input value={editingStudent.rollNumber} onChange={(e) => setEditingStudent({ ...editingStudent, rollNumber: e.target.value })} placeholder="Roll Number" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
                <input value={editingStudent.email ?? ""} onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })} placeholder="Email" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" />
                <input value={editingStudent.phone ?? ""} onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })} placeholder="Phone" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" />
              </div>
              <div className="flex gap-2 mt-3">
                <button type="submit" className="flex-1 bg-gray-900 text-white text-base py-2.5 rounded-lg hover:bg-gray-700 transition-colors">Save</button>
                <button type="button" onClick={() => setEditingStudent(null)} className="flex-1 border border-gray-400 text-gray-700 text-base py-2.5 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
              </div>
            </form>
          )}

          {students.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-gray-400">No students added yet</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              {students.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber)).map((s, i) => (
                <div key={s.id} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-gray-100" : ""}` }>
                  <span className="text-sm text-gray-500 w-10 shrink-0">{s.rollNumber}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-base text-gray-900">{s.name}</div>
                    {s.email && <div className="text-sm text-gray-400">{s.email}</div>}
                  </div>
                  <button onClick={() => setEditingStudent(s)} className="text-gray-400 hover:text-gray-700 p-1"><Pencil size={13} /></button>
                  <button onClick={() => handleDeleteStudent(s.id)} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Materials Tab */}
      {tab === "materials" && (
        <div>
          <div className="flex justify-end mb-3">
            <button onClick={() => setShowMaterialForm(!showMaterialForm)} className="flex items-center gap-1.5 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-lg hover:bg-gray-700 transition-colors">
              <Plus size={13} /> Add Material
            </button>
          </div>

          {showMaterialForm && (
            <form onSubmit={handleAddMaterial} className="bg-white border border-gray-200 rounded-2xl p-4 mb-3">
              <h3 className="font-semibold text-sm text-gray-900 mb-3">New Material</h3>
              <div className="space-y-2.5">
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Title *</label>
                  <input value={materialForm.title} onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })} placeholder="Material title" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Type</label>
                  <select value={materialForm.fileType} onChange={(e) => setMaterialForm({ ...materialForm, fileType: e.target.value as CourseMaterial["fileType"] })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:border-gray-600">
                    <option value="note">Note</option>
                    <option value="link">Link</option>
                    <option value="file">File reference</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">{materialForm.fileType === "link" ? "URL" : materialForm.fileType === "file" ? "File name / path" : "Content"} *</label>
                  {materialForm.fileType === "note" ? (
                    <textarea value={materialForm.content} onChange={(e) => setMaterialForm({ ...materialForm, content: e.target.value })} rows={4} placeholder="Write your note here..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600 resize-none" required />
                  ) : (
                    <input value={materialForm.content} onChange={(e) => setMaterialForm({ ...materialForm, content: e.target.value })} placeholder={materialForm.fileType === "link" ? "https://..." : "filename.pdf"} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
                  )}
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Description</label>
                  <input value={materialForm.description} onChange={(e) => setMaterialForm({ ...materialForm, description: e.target.value })} placeholder="Optional" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" />
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button type="submit" className="flex-1 bg-gray-900 text-white text-base py-2.5 rounded-lg hover:bg-gray-700 transition-colors">Add</button>
                <button type="button" onClick={() => setShowMaterialForm(false)} className="flex-1 border border-gray-400 text-gray-700 text-base py-2.5 rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
              </div>
            </form>
          )}

          {materials.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-gray-400">No materials added yet</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              {materials.sort((a, b) => b.createdAt - a.createdAt).map((m, i) => (
                <div key={m.id} className={`flex items-start gap-3 px-4 py-3 ${i > 0 ? "border-t border-gray-100" : ""}` }>
                  <div className="mt-0.5 shrink-0">{materialIcon(m.fileType)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-base font-medium text-gray-900">{m.title}</div>
                    {m.description && <div className="text-xs text-gray-500 mt-0.5">{m.description}</div>}
                    <div className="text-xs mt-1 break-all">
                      {m.fileType === "link" ? (
                        <a href={m.content} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{m.content}</a>
                      ) : m.fileType === "note" ? (
                        <span className="text-gray-400 whitespace-pre-wrap">{m.content.slice(0, 120)}{m.content.length > 120 ? "..." : ""}</span>
                      ) : (
                        <span className="text-gray-400">{m.content}</span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => handleDeleteMaterial(m.id)} className="text-gray-400 hover:text-red-500 p-1 shrink-0"><Trash2 size={13} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
