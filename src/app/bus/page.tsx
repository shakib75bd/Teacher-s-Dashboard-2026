"use client";
import { useState, useEffect } from "react";
import { getBusSchedules, addBusSchedule, deleteBusSchedule, updateBusSchedule, BusSchedule } from "@/lib/db";
import { Bus, Plus, Trash2, ChevronDown, Pencil, Check, X, MapPin, Clock } from "lucide-react";

type Stop = { name: string; time: string };

const EMPTY_FORM: Omit<BusSchedule, "id" | "createdAt"> = {
  routeName: "",
  busNumber: "",
  stops: [{ name: "", time: "" }],
  direction: "both",
};

export default function BusPage() {
  const [schedules, setSchedules] = useState<BusSchedule[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Omit<BusSchedule, "id" | "createdAt">>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  async function load() {
    setSchedules(await getBusSchedules());
  }

  useEffect(() => { load(); }, []);

  function addStop() {
    setForm({ ...form, stops: [...form.stops, { name: "", time: "" }] });
  }

  function removeStop(i: number) {
    setForm({ ...form, stops: form.stops.filter((_, idx) => idx !== i) });
  }

  function updateStop(i: number, field: keyof Stop, value: string) {
    const stops = [...form.stops];
    stops[i] = { ...stops[i], [field]: value };
    setForm({ ...form, stops });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.routeName.trim() || !form.busNumber.trim()) return;
    const validStops = form.stops.filter((s) => s.name.trim());
    if (editingId) {
      await updateBusSchedule(editingId, { ...form, stops: validStops });
      setEditingId(null);
    } else {
      await addBusSchedule({ ...form, stops: validStops });
    }
    setForm(EMPTY_FORM);
    setShowForm(false);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this bus schedule?")) return;
    await deleteBusSchedule(id);
    load();
  }

  function startEdit(s: BusSchedule) {
    setForm({ routeName: s.routeName, busNumber: s.busNumber, stops: s.stops.length > 0 ? s.stops : [{ name: "", time: "" }], direction: s.direction });
    setEditingId(s.id);
    setShowForm(true);
  }

  const directionLabel = (d: BusSchedule["direction"]) => {
    if (d === "morning") return "Morning";
    if (d === "evening") return "Evening";
    return "Both";
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Bus Schedule</h1>
          <p className="text-xs text-gray-500">Routes and stop timings</p>
        </div>
        <button
          onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowForm(!showForm); }}
          className="flex items-center gap-1.5 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-lg hover:bg-gray-700 transition-colors"
        >
          <Plus size={14} /> Add Route
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-4 mb-4">
          <h2 className="font-semibold text-sm text-gray-900 mb-3">{editingId ? "Edit Route" : "New Route"}</h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Route Name *</label>
                <input value={form.routeName} onChange={(e) => setForm({ ...form, routeName: e.target.value })} placeholder="e.g. Route A" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Bus Number *</label>
                <input value={form.busNumber} onChange={(e) => setForm({ ...form, busNumber: e.target.value })} placeholder="e.g. BUS-12" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" required />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">Direction</label>
              <div className="relative">
                <select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as BusSchedule["direction"] })} className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-gray-600 pr-8">
                  <option value="morning">Morning only</option>
                  <option value="evening">Evening only</option>
                  <option value="both">Both</option>
                </select>
                <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Stops */}
            <div>
              <label className="text-xs text-gray-600 mb-2 block">Stops</label>
              <div className="space-y-2">
                {form.stops.map((stop, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <span className="text-xs text-gray-500 w-4">{i + 1}</span>
                    <input value={stop.name} onChange={(e) => updateStop(i, "name", e.target.value)} placeholder="Stop name" className="flex-1 border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:border-gray-600" />
                    <input type="time" value={stop.time} onChange={(e) => updateStop(i, "time", e.target.value)} className="w-24 border border-gray-300 rounded-lg px-2 py-1.5 text-xs text-gray-900 bg-white focus:outline-none focus:border-gray-600" />
                    {form.stops.length > 1 && (
                      <button type="button" onClick={() => removeStop(i)} className="text-gray-400 hover:text-red-500 p-0.5"><X size={13} /></button>
                    )}
                  </div>
                ))}
              </div>
              <button type="button" onClick={addStop} className="mt-2 text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1">
                <Plus size={12} /> Add stop
              </button>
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

      {schedules.length === 0 && !showForm ? (
        <div className="text-center py-12">
          <Bus size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No bus schedules yet</p>
          <p className="text-xs text-gray-500 mt-1">Add bus routes and stop timings</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          {schedules.map((s, i) => (
            <div key={s.id} className={i > 0 ? "border-t border-gray-100" : ""}>
              <div
                className="flex items-center gap-3 px-4 py-3.5 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpanded(expanded === s.id ? null : s.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-base text-gray-900">{s.routeName}</span>
                    <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">{s.busNumber}</span>
                  </div>
                  <div className="text-sm text-gray-500 mt-0.5">{directionLabel(s.direction)} · {s.stops.length} stop{s.stops.length !== 1 ? "s" : ""}</div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); startEdit(s); }} className="text-gray-400 hover:text-gray-700 p-1"><Pencil size={13} /></button>
                <button onClick={(e) => { e.stopPropagation(); handleDelete(s.id); }} className="text-gray-400 hover:text-red-500 p-1"><Trash2 size={13} /></button>
                <ChevronDown size={14} className={`text-gray-300 transition-transform ${expanded === s.id ? "rotate-180" : ""}`} />
              </div>
              {expanded === s.id && s.stops.length > 0 && (
                <div className="border-t border-gray-100 px-4 py-3 space-y-2">
                  {s.stops.map((stop, si) => (
                    <div key={si} className="flex items-center gap-3">
                      <div className="w-4 flex flex-col items-center">
                        <MapPin size={10} className="text-gray-400" />
                        {si < s.stops.length - 1 && <div className="w-px h-4 bg-gray-100 mt-1" />}
                      </div>
                      <span className="flex-1 text-sm text-gray-700">{stop.name}</span>
                      {stop.time && (
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Clock size={10} />
                          {stop.time}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
