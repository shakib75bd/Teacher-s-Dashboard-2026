import { openDB, DBSchema, IDBPDatabase } from "idb";

export interface Student {
  id: string;
  name: string;
  rollNumber: string;
  classId: string;
  email?: string;
  phone?: string;
  createdAt: number;
}

export interface Class {
  id: string;
  name: string;
  subject: string;
  description?: string;
  createdAt: number;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: "present" | "absent" | "late";
  createdAt: number;
}

export interface CourseMaterial {
  id: string;
  classId: string;
  title: string;
  description?: string;
  fileType: "note" | "link" | "file";
  content: string; // URL or text content
  createdAt: number;
}

export interface ScheduleEntry {
  id: string;
  classId: string;
  className: string;
  subject: string;
  day: string; // Monday, Tuesday, etc.
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  room?: string;
  reminder: boolean;
  reminderMinutes: number;
  createdAt: number;
}

export interface BusSchedule {
  id: string;
  routeName: string;
  busNumber: string;
  stops: { name: string; time: string }[];
  direction: "morning" | "evening" | "both";
  createdAt: number;
}

interface TeacherDB extends DBSchema {
  classes: { key: string; value: Class };
  students: { key: string; value: Student; indexes: { classId: string } };
  attendance: {
    key: string;
    value: AttendanceRecord;
    indexes: { classId: string; date: string; "classId-date": [string, string] };
  };
  materials: { key: string; value: CourseMaterial; indexes: { classId: string } };
  schedules: { key: string; value: ScheduleEntry; indexes: { classId: string } };
  busSchedules: { key: string; value: BusSchedule };
}

let dbPromise: Promise<IDBPDatabase<TeacherDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<TeacherDB>("teachers-dashboard", 1, {
      upgrade(db) {
        db.createObjectStore("classes", { keyPath: "id" });

        const studentStore = db.createObjectStore("students", { keyPath: "id" });
        studentStore.createIndex("classId", "classId");

        const attendanceStore = db.createObjectStore("attendance", { keyPath: "id" });
        attendanceStore.createIndex("classId", "classId");
        attendanceStore.createIndex("date", "date");
        attendanceStore.createIndex("classId-date", ["classId", "date"]);

        const materialStore = db.createObjectStore("materials", { keyPath: "id" });
        materialStore.createIndex("classId", "classId");

        const scheduleStore = db.createObjectStore("schedules", { keyPath: "id" });
        scheduleStore.createIndex("classId", "classId");

        db.createObjectStore("busSchedules", { keyPath: "id" });
      },
    });
  }
  return dbPromise;
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ---- Classes ----
export async function getClasses(): Promise<Class[]> {
  const db = await getDB();
  return db.getAll("classes");
}

export async function addClass(data: Omit<Class, "id" | "createdAt">): Promise<Class> {
  const db = await getDB();
  const entry: Class = { ...data, id: generateId(), createdAt: Date.now() };
  await db.put("classes", entry);
  return entry;
}

export async function updateClass(id: string, data: Partial<Omit<Class, "id" | "createdAt">>): Promise<void> {
  const db = await getDB();
  const existing = await db.get("classes", id);
  if (!existing) throw new Error("Class not found");
  await db.put("classes", { ...existing, ...data });
}

export async function deleteClass(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("classes", id);
  // cascade delete students, attendance, materials, schedules
  const tx = db.transaction(["students", "attendance", "materials", "schedules"], "readwrite");
  const students = await tx.objectStore("students").index("classId").getAllKeys(id);
  for (const k of students) await tx.objectStore("students").delete(k);
  const att = await tx.objectStore("attendance").index("classId").getAllKeys(id);
  for (const k of att) await tx.objectStore("attendance").delete(k);
  const mats = await tx.objectStore("materials").index("classId").getAllKeys(id);
  for (const k of mats) await tx.objectStore("materials").delete(k);
  const schs = await tx.objectStore("schedules").index("classId").getAllKeys(id);
  for (const k of schs) await tx.objectStore("schedules").delete(k);
  await tx.done;
}

// ---- Students ----
export async function getStudentsByClass(classId: string): Promise<Student[]> {
  const db = await getDB();
  return db.getAllFromIndex("students", "classId", classId);
}

export async function addStudent(data: Omit<Student, "id" | "createdAt">): Promise<Student> {
  const db = await getDB();
  const entry: Student = { ...data, id: generateId(), createdAt: Date.now() };
  await db.put("students", entry);
  return entry;
}

export async function updateStudent(id: string, data: Partial<Omit<Student, "id" | "createdAt">>): Promise<void> {
  const db = await getDB();
  const existing = await db.get("students", id);
  if (!existing) throw new Error("Student not found");
  await db.put("students", { ...existing, ...data });
}

export async function deleteStudent(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("students", id);
}

export async function getAllStudents(): Promise<Student[]> {
  const db = await getDB();
  return db.getAll("students");
}

// ---- Attendance ----
export async function getAttendanceByClassAndDate(
  classId: string,
  date: string
): Promise<AttendanceRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex("attendance", "classId-date", [classId, date]);
}

export async function getAttendanceByClass(classId: string): Promise<AttendanceRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex("attendance", "classId", classId);
}

export async function saveAttendance(
  classId: string,
  date: string,
  records: { studentId: string; status: "present" | "absent" | "late" }[]
): Promise<void> {
  const db = await getDB();
  // Remove existing for this class+date
  const existing = await db.getAllFromIndex("attendance", "classId-date", [classId, date]);
  const tx = db.transaction("attendance", "readwrite");
  for (const rec of existing) await tx.store.delete(rec.id);
  for (const rec of records) {
    const entry: AttendanceRecord = {
      id: generateId(),
      classId,
      studentId: rec.studentId,
      date,
      status: rec.status,
      createdAt: Date.now(),
    };
    await tx.store.put(entry);
  }
  await tx.done;
}

// ---- Materials ----
export async function getMaterialsByClass(classId: string): Promise<CourseMaterial[]> {
  const db = await getDB();
  return db.getAllFromIndex("materials", "classId", classId);
}

export async function addMaterial(data: Omit<CourseMaterial, "id" | "createdAt">): Promise<CourseMaterial> {
  const db = await getDB();
  const entry: CourseMaterial = { ...data, id: generateId(), createdAt: Date.now() };
  await db.put("materials", entry);
  return entry;
}

export async function deleteMaterial(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("materials", id);
}

// ---- Schedules ----
export async function getSchedules(): Promise<ScheduleEntry[]> {
  const db = await getDB();
  return db.getAll("schedules");
}

export async function addSchedule(data: Omit<ScheduleEntry, "id" | "createdAt">): Promise<ScheduleEntry> {
  const db = await getDB();
  const entry: ScheduleEntry = { ...data, id: generateId(), createdAt: Date.now() };
  await db.put("schedules", entry);
  return entry;
}

export async function updateSchedule(id: string, data: Partial<Omit<ScheduleEntry, "id" | "createdAt">>): Promise<void> {
  const db = await getDB();
  const existing = await db.get("schedules", id);
  if (!existing) throw new Error("Schedule not found");
  await db.put("schedules", { ...existing, ...data });
}

export async function deleteSchedule(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("schedules", id);
}

// ---- Bus Schedules ----
export async function getBusSchedules(): Promise<BusSchedule[]> {
  const db = await getDB();
  return db.getAll("busSchedules");
}

export async function addBusSchedule(data: Omit<BusSchedule, "id" | "createdAt">): Promise<BusSchedule> {
  const db = await getDB();
  const entry: BusSchedule = { ...data, id: generateId(), createdAt: Date.now() };
  await db.put("busSchedules", entry);
  return entry;
}

export async function updateBusSchedule(id: string, data: Partial<Omit<BusSchedule, "id" | "createdAt">>): Promise<void> {
  const db = await getDB();
  const existing = await db.get("busSchedules", id);
  if (!existing) throw new Error("Bus schedule not found");
  await db.put("busSchedules", { ...existing, ...data });
}

export async function deleteBusSchedule(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("busSchedules", id);
}
