"use client";

import { useEffect, useRef, useState } from "react";
import AdminLayout from "@/components/Admin/AdminLayout";
import { Trash2, Search, Download, ClipboardList, ChevronDown, Check } from "lucide-react";
import ConfirmModal from "@/components/Admin/ConfirmModal";

export default function AdminRegistrations() {
    const token = typeof window !== "undefined" ? localStorage.getItem("admin_token") : "";

    const [regs, setRegs] = useState([]);
    const [regsLoading, setRegsLoading] = useState(true);
    const [q, setQ] = useState("");
    const [eventFilter, setEventFilter] = useState("all");
    const [refreshTick, setRefreshTick] = useState(0);
    const [regDelete, setRegDelete] = useState({ open: false, id: null });
    const [events, setEvents] = useState([]);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Close custom dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Load events (already sorted: Upcoming first, then Past newest -> oldest)
    useEffect(() => {
        const urlEvent =
            typeof window !== "undefined"
                ? new URLSearchParams(window.location.search).get("event")
                : null;

        fetch("/api/events")
            .then((r) => (r.ok ? r.json() : []))
            .then((data) => {
                const list = Array.isArray(data) ? data : [];
                setEvents(list);
                if (urlEvent) {
                    setEventFilter(urlEvent);
                } else if (list.length > 0) {
                    setEventFilter((cur) => (cur === "all" ? list[0]._id : cur));
                }
            })
            .catch(() => { /* ignore */ });
    }, []);

    // Fetch registrations (debounced search + event filter)
    useEffect(() => {
        let cancelled = false;
        const t = setTimeout(async () => {
            setRegsLoading(true);
            try {
                const res = await fetch(
                    `/api/registrations?q=${encodeURIComponent(q)}&event=${encodeURIComponent(eventFilter)}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (res.ok) {
                    const data = await res.json();
                    if (!cancelled) setRegs(Array.isArray(data) ? data : []);
                }
            } catch { /* ignore */ }
            if (!cancelled) setRegsLoading(false);
        }, 250);
        return () => { cancelled = true; clearTimeout(t); };
    }, [q, eventFilter, refreshTick, token]);

    const exportCsv = () => {
        const esc = (v) => {
            const s = String(v ?? "");
            return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        const header = ["Name", "Email", "Program", "Semester", "University", "Department", "Event", "Registered At"];
        const rows = regs.map((r) => [
            r.name,
            r.email,
            r.program,
            r.semester,
            r.university,
            r.department,
            r.event?.title || "General",
            new Date(r.createdAt).toLocaleString(),
        ]);
        const csv = [header, ...rows].map((row) => row.map(esc).join(",")).join("\r\n");
        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `registrations-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    const confirmRegDelete = async () => {
        const id = regDelete.id;
        setRegDelete({ open: false, id: null });
        if (!id) return;
        try {
            const res = await fetch(`/api/registrations/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) setRefreshTick((v) => v + 1);
            else alert("Failed to delete registration");
        } catch {
            alert("An error occurred while deleting");
        }
    };

    const selectedEventObj = events.find((e) => e._id === eventFilter);
    const selectedLabel =
        eventFilter === "all"
            ? "All Events"
            : eventFilter === "global"
            ? "General (Untagged)"
            : selectedEventObj?.title || "Select Event";

    return (
        <AdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-black text-white">Registrations</h2>
                        <p className="text-gray-500 text-sm mt-1">
                            {regs.length} submission{regs.length !== 1 ? "s" : ""} &middot; Search, filter by event, and export to CSV.
                        </p>
                    </div>
                    <button
                        onClick={exportCsv}
                        disabled={regs.length === 0}
                        className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 text-sm disabled:opacity-40"
                    >
                        <Download className="w-4 h-4" /> Export CSV ({regs.length})
                    </button>
                </div>

                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-3">
                    {/* Search */}
                    <div className="relative flex-1 min-w-[220px] max-w-md">
                        <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search name, email, program, university..."
                            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                    </div>

                    {/* Sleek Custom Event Filter Dropdown */}
                    <div ref={dropdownRef} className="relative w-full sm:w-72">
                        <button
                            type="button"
                            onClick={() => setDropdownOpen((o) => !o)}
                            className="w-full flex items-center justify-between gap-3 bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white transition-colors"
                        >
                            <span className="truncate text-left font-medium">{selectedLabel}</span>
                            <ChevronDown
                                className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${
                                    dropdownOpen ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {dropdownOpen && (
                            <div className="absolute right-0 mt-2 w-full sm:w-80 max-h-72 overflow-y-auto bg-[#0f1629] border border-white/10 rounded-xl shadow-2xl shadow-black/60 z-50 py-1.5">
                                {[
                                    { id: "all", label: "All Events", meta: null },
                                    { id: "global", label: "General (Untagged)", meta: null },
                                ].map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => { setEventFilter(opt.id); setDropdownOpen(false); }}
                                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors ${
                                            eventFilter === opt.id
                                                ? "bg-blue-600/20 text-blue-300 font-bold"
                                                : "text-gray-300 hover:bg-white/[0.05]"
                                        }`}
                                    >
                                        <span className="truncate">{opt.label}</span>
                                        {eventFilter === opt.id && <Check className="w-3.5 h-3.5 shrink-0 text-blue-400" />}
                                    </button>
                                ))}

                                {events.length > 0 && (
                                    <div className="my-1.5 border-t border-white/[0.06]" />
                                )}

                                {events.map((ev) => {
                                    const active = eventFilter === ev._id;
                                    return (
                                        <button
                                            key={ev._id}
                                            type="button"
                                            onClick={() => { setEventFilter(ev._id); setDropdownOpen(false); }}
                                            className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors ${
                                                active
                                                    ? "bg-blue-600/20 text-blue-300 font-bold"
                                                    : "text-gray-300 hover:bg-white/[0.05]"
                                            }`}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate">{ev.title}</p>
                                                <p className="text-[10px] text-gray-500 mt-0.5">
                                                    {ev.status === "upcoming"
                                                        ? ev.date ? `Upcoming · ${ev.date}` : "Upcoming · Coming Soon"
                                                        : ev.date || "Archived"}
                                                </p>
                                            </div>
                                            {active && <Check className="w-3.5 h-3.5 shrink-0 text-blue-400" />}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden">
                    {regsLoading ? (
                        <div className="p-12 text-center">
                            <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />
                        </div>
                    ) : regs.length === 0 ? (
                        <div className="p-12 text-center text-gray-500 flex flex-col items-center gap-3">
                            <ClipboardList className="w-8 h-8 text-gray-600" />
                            <p className="text-sm">No registrations found for this filter.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/[0.06]">
                                        <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-500">Applicant</th>
                                        <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-500">Program / Sem</th>
                                        <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-500">University / Dept</th>
                                        <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-500">Event</th>
                                        <th className="text-left px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-500">Submitted</th>
                                        <th className="text-right px-5 py-3.5 text-xs font-bold uppercase tracking-widest text-gray-500">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {regs.map((r) => (
                                        <tr key={r._id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                                            <td className="px-5 py-3.5">
                                                <p className="text-white font-semibold">{r.name}</p>
                                                <p className="text-xs text-gray-400">{r.email}</p>
                                            </td>
                                            <td className="px-5 py-3.5 text-gray-300">
                                                <p>{r.program}</p>
                                                <p className="text-xs text-gray-500">Semester {r.semester}</p>
                                            </td>
                                            <td className="px-5 py-3.5 text-gray-300">
                                                <p>{r.university}</p>
                                                <p className="text-xs text-gray-500">{r.department}</p>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/20">
                                                    {r.event?.title || "General"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">
                                                {new Date(r.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <button
                                                    onClick={() => setRegDelete({ open: true, id: r._id })}
                                                    className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors"
                                                    title="Delete registration"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <ConfirmModal
                isOpen={regDelete.open}
                onClose={() => setRegDelete({ open: false, id: null })}
                onConfirm={confirmRegDelete}
                title="Delete Registration"
                message="Are you sure you want to remove this registration record?"
            />
        </AdminLayout>
    );
}
