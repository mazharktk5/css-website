"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/components/Admin/AdminLayout";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Save,
    Calendar,
    MapPin,
    Tag,
    CheckCircle2,
    Users,
    Link as LinkIcon,
    Bell,
} from "lucide-react";
import ConfirmModal from "@/components/Admin/ConfirmModal";
import ImageUpload from "@/components/Admin/ImageUpload";

const emptyRegistration = {
    enabled: true,
    mode: "builtin",
    externalLink: "",
    deadline: "",
    showPopup: true,
};

const emptyEvent = {
    title: "",
    status: "upcoming",
    date: "",
    time: "",
    location: "",
    image: "",
    description: "",
    tags: "",
    category: "",
    participants: "",
    registration: { ...emptyRegistration },
};

function toLocalDateTimeInput(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const tzOffset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
}

export default function AdminEvents() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyEvent);
    const [saving, setSaving] = useState(false);
    const [deleteModal, setDeleteModal] = useState({ open: false, id: null });

    const token = typeof window !== "undefined" ? localStorage.getItem("admin_token") : "";

    const fetchEvents = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/events`);
            const data = await res.json();
            setEvents(Array.isArray(data) ? data : []);
        } catch { /* ignore */ }
        setLoading(false);
    };

    useEffect(() => { fetchEvents(); }, []);

    const openAdd = () => {
        setEditing(null);
        setForm({ ...emptyEvent, registration: { ...emptyRegistration } });
        setModalOpen(true);
    };

    const openEdit = (event) => {
        setEditing(event._id);
        const reg = event.registration || {};
        setForm({
            ...emptyEvent,
            ...event,
            status: event.status || "past",
            tags: Array.isArray(event.tags) ? event.tags.join(", ") : event.tags || "",
            registration: {
                enabled: !!reg.enabled,
                mode: reg.mode || "builtin",
                externalLink: reg.externalLink || "",
                deadline: toLocalDateTimeInput(reg.deadline),
                showPopup: reg.showPopup ?? true,
            },
        });
        setModalOpen(true);
    };

    const setReg = (patch) => {
        setForm((prev) => ({
            ...prev,
            registration: { ...prev.registration, ...patch },
        }));
    };

    const handleSave = async () => {
        setSaving(true);
        const isUpcoming = form.status === "upcoming";
        const reg = form.registration || emptyRegistration;

        const body = {
            title: form.title.trim(),
            status: form.status,
            date: form.date || "",
            time: form.time || "",
            location: form.location || "",
            image: form.image || "",
            description: form.description || "",
            category: form.category.trim(),
            participants: isUpcoming ? "" : (form.participants || ""),
            tags: typeof form.tags === "string"
                ? form.tags.split(",").map((t) => t.trim()).filter(Boolean)
                : form.tags,
            registration: isUpcoming
                ? {
                    enabled: !!reg.enabled,
                    mode: reg.mode === "external" ? "external" : "builtin",
                    externalLink: reg.mode === "external" ? reg.externalLink.trim() : "",
                    deadline: reg.deadline ? new Date(reg.deadline).toISOString() : null,
                    showPopup: !!reg.enabled && !!reg.showPopup,
                }
                : {
                    enabled: false,
                    mode: "builtin",
                    externalLink: "",
                    deadline: null,
                    showPopup: false,
                },
        };

        try {
            if (editing) {
                await fetch(`/api/events/${editing}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify(body),
                });
            } else {
                await fetch("/api/events", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify(body),
                });
            }
            setModalOpen(false);
            fetchEvents();
        } catch { /* ignore */ }
        setSaving(false);
    };

    const handleMarkCompleted = async (event) => {
        const today = new Date().toISOString().slice(0, 10);
        try {
            await fetch(`/api/events/${event._id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    status: "past",
                    date: event.date || today,
                    registration: {
                        enabled: false,
                        mode: event.registration?.mode || "builtin",
                        externalLink: event.registration?.externalLink || "",
                        deadline: null,
                        showPopup: false,
                    },
                }),
            });
            fetchEvents();
        } catch { /* ignore */ }
    };

    const handleDelete = (id) => {
        setDeleteModal({ open: true, id });
    };

    const confirmDelete = async () => {
        const id = deleteModal.id;
        await fetch(`/api/events/${id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
        });
        fetchEvents();
    };

    const isUpcomingForm = form.status === "upcoming";
    const externalMissing =
        isUpcomingForm &&
        form.registration?.enabled &&
        form.registration?.mode === "external" &&
        !form.registration?.externalLink?.trim();

    const saveDisabled =
        saving ||
        !form.title.trim() ||
        !form.category.trim() ||
        (!isUpcomingForm && !form.date) ||
        externalMissing;

    const upcomingCount = events.filter((e) => e.status === "upcoming").length;

    return (
        <AdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-black text-white">Events Management</h2>
                        <p className="text-gray-500 text-sm mt-1">
                            {upcomingCount} upcoming &middot; {events.length - upcomingCount} archived &middot; Registration &amp; popups are managed right inside each event.
                        </p>
                    </div>
                    <button
                        onClick={openAdd}
                        className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 text-sm"
                    >
                        <Plus className="w-4 h-4" /> Add Event
                    </button>
                </div>

                {/* Events Table */}
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden">
                    {loading ? (
                        <div className="p-12 text-center">
                            <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />
                        </div>
                    ) : events.length === 0 ? (
                        <div className="p-12 text-center text-gray-500">No events found. Click &quot;Add Event&quot; to get started.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/[0.06]">
                                        <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Event</th>
                                        <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Status</th>
                                        <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Category</th>
                                        <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Date</th>
                                        <th className="text-right px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {events.map((event) => {
                                        const isUp = event.status === "upcoming";
                                        const regOpen = isUp && event.registration?.enabled &&
                                            (!event.registration?.deadline || new Date(event.registration.deadline) >= new Date());
                                        return (
                                            <tr key={event._id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                                                <td className="px-6 py-4">
                                                    <p className="text-white font-semibold">{event.title}</p>
                                                    {event.location && (
                                                        <p className="text-xs text-gray-500 mt-0.5">{event.location}</p>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        {isUp ? (
                                                            <>
                                                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/25">
                                                                    {regOpen ? "Registration Open" : "Upcoming"}
                                                                </span>
                                                                {regOpen && event.registration?.showPopup && (
                                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                                                                        Popup
                                                                    </span>
                                                                )}
                                                            </>
                                                        ) : (
                                                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/5 text-gray-400 border border-white/10">
                                                                Completed
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/[0.05] text-gray-300 border border-white/10">
                                                        {event.category}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-gray-400 whitespace-nowrap">
                                                    {isUp && !event.date ? "Coming Soon" : event.date || "—"}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <Link
                                                            href={`/admin/registrations?event=${event._id}`}
                                                            title="View Registrations"
                                                            className="p-2 rounded-lg hover:bg-white/[0.06] text-gray-400 hover:text-blue-300 transition-colors"
                                                        >
                                                            <Users className="w-4 h-4" />
                                                        </Link>
                                                        {isUp && (
                                                            <button
                                                                onClick={() => handleMarkCompleted(event)}
                                                                title="Mark Completed & Archive"
                                                                className="p-2 rounded-lg hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-400 transition-colors"
                                                            >
                                                                <CheckCircle2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => openEdit(event)}
                                                            title="Edit Event"
                                                            className="p-2 rounded-lg hover:bg-white/[0.05] text-gray-400 hover:text-blue-400 transition-colors"
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(event._id)}
                                                            title="Delete Event"
                                                            className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
                    <div className="bg-[#111827] border border-white/[0.08] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
                            <h3 className="text-lg font-black text-white">{editing ? "Edit Event" : "Add Event"}</h3>
                            <button onClick={() => setModalOpen(false)} className="p-2 hover:bg-white/[0.05] rounded-lg text-gray-400">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-5">
                            {/* Step 1: Event Type */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Event Type</label>
                                <div className="grid grid-cols-2 gap-3">
                                    {[
                                        { value: "upcoming", label: "Upcoming Event" },
                                        { value: "past", label: "Past Event (Archive)" },
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setForm({ ...form, status: opt.value })}
                                            className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                                                form.status === opt.value
                                                    ? "bg-blue-600/20 border-blue-500/50 text-blue-300"
                                                    : "bg-white/[0.03] border-white/[0.08] text-gray-400 hover:text-white"
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Step 2: Event Basics */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <InputField label="Title" icon={<Tag className="w-4 h-4" />} value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
                                <InputField label="Category" value={form.category} onChange={(v) => setForm({ ...form, category: v })} placeholder="e.g. AI, Web Development, Workshop" />
                                <InputField
                                    label={isUpcomingForm ? "Date (Optional)" : "Date"}
                                    icon={<Calendar className="w-4 h-4" />}
                                    type="date"
                                    value={form.date}
                                    onChange={(v) => setForm({ ...form, date: v })}
                                />
                                <InputField
                                    label={isUpcomingForm ? "Time (Optional)" : "Time"}
                                    value={form.time}
                                    onChange={(v) => setForm({ ...form, time: v })}
                                    placeholder="e.g. 2:00 PM - 5:00 PM"
                                />
                                <InputField
                                    label={isUpcomingForm ? "Location (Optional)" : "Location"}
                                    icon={<MapPin className="w-4 h-4" />}
                                    value={form.location}
                                    onChange={(v) => setForm({ ...form, location: v })}
                                    placeholder={isUpcomingForm ? "e.g. Auditorium / TBA" : ""}
                                />
                                {!isUpcomingForm && (
                                    <InputField label="Participants" value={form.participants} onChange={(v) => setForm({ ...form, participants: v })} placeholder="e.g. 50+ students" />
                                )}
                            </div>

                            {/* Step 3: Registration & Popup (Upcoming only) */}
                            {isUpcomingForm && (
                                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-5 space-y-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-bold text-white">Open Registration</p>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                Automatically adds Register buttons to the top bar, event page, and optional home popup.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setReg({ enabled: !form.registration.enabled })}
                                            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                                                form.registration.enabled ? "bg-blue-600" : "bg-white/15"
                                            }`}
                                        >
                                            <span
                                                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                                                    form.registration.enabled ? "translate-x-5" : "translate-x-0"
                                                }`}
                                            />
                                        </button>
                                    </div>

                                    {form.registration.enabled && (
                                        <div className="pt-3 border-t border-white/[0.06] space-y-4">
                                            <div className="grid grid-cols-2 gap-3">
                                                {[
                                                    { value: "builtin", label: "Built-in Form (Recommended)" },
                                                    { value: "external", label: "External Link (Google Form)" },
                                                ].map((m) => (
                                                    <button
                                                        key={m.value}
                                                        type="button"
                                                        onClick={() => setReg({ mode: m.value })}
                                                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                                                            form.registration.mode === m.value
                                                                ? "bg-blue-600/20 border-blue-500/50 text-blue-300"
                                                                : "bg-white/[0.03] border-white/[0.08] text-gray-400 hover:text-white"
                                                        }`}
                                                    >
                                                        {m.label}
                                                    </button>
                                                ))}
                                            </div>

                                            {form.registration.mode === "external" && (
                                                <InputField
                                                    label="External Registration URL"
                                                    icon={<LinkIcon className="w-4 h-4" />}
                                                    value={form.registration.externalLink}
                                                    onChange={(v) => setReg({ externalLink: v })}
                                                    placeholder="https://docs.google.com/forms/..."
                                                />
                                            )}

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                                <InputField
                                                    label="Registration Deadline (Optional)"
                                                    icon={<Calendar className="w-4 h-4" />}
                                                    type="datetime-local"
                                                    value={form.registration.deadline}
                                                    onChange={(v) => setReg({ deadline: v })}
                                                />
                                                <label className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={!!form.registration.showPopup}
                                                        onChange={(e) => setReg({ showPopup: e.target.checked })}
                                                        className="w-4 h-4 accent-blue-600 rounded"
                                                    />
                                                    <span className="flex items-center gap-1.5 text-xs font-bold text-gray-200">
                                                        <Bell className="w-3.5 h-3.5 text-blue-400" />
                                                        Show Home Popup
                                                    </span>
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <ImageUpload label="Event Image" value={form.image} onChange={(url) => setForm({ ...form, image: url })} />
                            <InputField label="Tags (comma separated)" value={form.tags} onChange={(v) => setForm({ ...form, tags: v })} placeholder="Workshop, AI, Hackathon" />
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-gray-400">Description</label>
                                <textarea
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    rows={3}
                                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all resize-none text-sm"
                                />
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/[0.06]">
                            <button onClick={() => setModalOpen(false)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-400 hover:text-white hover:bg-white/[0.05] transition-all">
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={saveDisabled}
                                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 text-sm disabled:opacity-50"
                            >
                                <Save className="w-4 h-4" />
                                {saving ? "Saving..." : "Save Event"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={deleteModal.open}
                onClose={() => setDeleteModal({ open: false, id: null })}
                onConfirm={confirmDelete}
                title="Delete Event"
                message="Are you sure you want to delete this event? This action cannot be undone."
            />
        </AdminLayout>
    );
}

function InputField({ label, value, onChange, type = "text", placeholder = "", icon }) {
    return (
        <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-gray-400">{label}</label>
            <div className="relative">
                {icon && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">{icon}</div>}
                <input
                    type={type}
                    value={value || ""}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={`w-full bg-white/[0.05] border border-white/[0.08] rounded-xl ${icon ? "pl-11" : "pl-4"} pr-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-sm`}
                />
            </div>
        </div>
    );
}
