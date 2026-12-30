"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/components/Admin/AdminLayout";
import { Upload, Trash2, Search, FileText, Download, CheckCircle, XCircle, AlertCircle, Trophy, Pencil, X } from "lucide-react";
import ConfirmModal from "@/components/Admin/ConfirmModal";
import ImageUpload from "@/components/Admin/ImageUpload";
import SignatoryPicker from "@/components/Admin/certificates/SignatoryPicker";
import { readRecipients, skippedNote } from "@/lib/certificates/readRecipients";
import { fillPlaceholders, needsSpeaker } from "@/lib/certificates/text.mjs";
import TemplateManager from "@/components/Admin/certificates/TemplateManager";

export default function AdminCertificates() {
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState(false);
    const [deleteModal, setDeleteModal] = useState({ open: false, eventName: null });
    const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: '' }

    // Kahoot section state
    const [kahootBatches, setKahootBatches] = useState([]);
    const [kahootLoading, setKahootLoading] = useState(true);
    const [kahootImporting, setKahootImporting] = useState(false);
    const [kahootStatus, setKahootStatus] = useState(null);
    const [kahootSessionName, setKahootSessionName] = useState("");
    const [kahootSessionDate, setKahootSessionDate] = useState("");
    const [kahootWinners, setKahootWinners] = useState([
        { name: "", email: "" },
        { name: "", email: "" },
        { name: "", email: "" },
    ]);

    // Kahoot edit state
    const [editingKahootBatch, setEditingKahootBatch] = useState(null); // original session name
    const [kahootEditSessionName, setKahootEditSessionName] = useState("");
    const [kahootEditSessionDate, setKahootEditSessionDate] = useState("");
    const [kahootEditWinners, setKahootEditWinners] = useState([
        { name: "", email: "", position: 1 },
        { name: "", email: "", position: 2 },
        { name: "", email: "", position: 3 },
    ]);
    const [kahootEditStatus, setKahootEditStatus] = useState(null);
    const [kahootEditSaving, setKahootEditSaving] = useState(false);

    const token = typeof window !== "undefined" ? localStorage.getItem("admin_token") : "";

    const fetchBatches = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/certificates?adminType=session", {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setBatches(Array.isArray(data) ? data : []);
        } catch { /* ignore */ }
        setLoading(false);
    };

    const fetchKahootBatches = async () => {
        setKahootLoading(true);
        try {
            const res = await fetch("/api/certificates?adminType=kahoot", {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setKahootBatches(Array.isArray(data) ? data : []);
        } catch { /* ignore */ }
        setKahootLoading(false);
    };

    useEffect(() => {
        fetchBatches();
        fetchKahootBatches();
    }, []);

    const [eventTitle, setEventTitle] = useState("");
    const [description, setDescription] = useState("");
    const [roleLead, setRoleLead] = useState("");
    const [rightSignature, setRightSignature] = useState("");
    const [leadSignatureUrl, setLeadSignatureUrl] = useState("");

    const [speakerName, setSpeakerName] = useState("");
    const [tab, setTab] = useState("session");
    const [designs, setDesigns] = useState([]);
    const [designKey, setDesignKey] = useState("");

    useEffect(() => {
        fetch("/api/certificate-templates", { headers: { Authorization: `Bearer ${localStorage.getItem("admin_token")}` } })
            .then((res) => (res.ok ? res.json() : []))
            .then(setDesigns)
            .catch(() => {});
    }, []);

    // What was typed, else the wording saved with the chosen (or default) design
    const design = designs.find((t) => (designKey ? t.key === designKey : t.isDefault));
    const defaultWording = design?.layout?.description?.text || "";
    const wording = description.trim() || defaultWording;
    const missingDetails = !eventTitle || !wording || (needsSpeaker(wording) && !speakerName.trim());

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (missingDetails) {
            setStatus({ type: "error", message: "Please fill in required details (Title and Description) before uploading." });
            return;
        }

        setImporting(true);
        setStatus(null);

        try {
            const { recipients, errors } = await readRecipients(file);
            const records = recipients.map(({ name, email }) => ({
                fullName: name,
                email,
                eventName: eventTitle.trim(),
                description: fillPlaceholders(wording, { event: eventTitle.trim(), speaker: speakerName.trim() }),
                rightSignatureName: rightSignature.trim(),
                rightSignatureRole: roleLead.trim(),
                leadSignatureUrl,
                templateKey: designKey,
            }));

            const res = await fetch("/api/certificates", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ records }),
            });

            if (res.ok) {
                setStatus({ type: "success", message: `${records.length} records imported successfully!${skippedNote(errors)}` });
                setEventTitle("");
                setSpeakerName("");
                setDescription("");
                setRightSignature("");
                setRoleLead("");
                setLeadSignatureUrl("");
                fetchBatches();
            } else {
                const error = await res.json();
                setStatus({ type: "error", message: error.error || "Failed to import records" });
            }
        } catch (err) {
            setStatus({ type: "error", message: err.message || "Could not read the file." });
        }
        setImporting(false);
        e.target.value = "";
    };

    // ── Session batch edit ──
    const [editBatch, setEditBatch] = useState(null);

    const saveBatch = async () => {
        const res = await fetch("/api/certificates", {
            method: "PATCH",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ eventName: editBatch._id, type: "session", updates: editBatch }),
        });
        const data = await res.json();
        setStatus(res.ok
            ? { type: "success", message: `Batch updated: ${data.modifiedCount} certificate(s).` }
            : { type: "error", message: data.error || "Failed to update batch" });
        if (res.ok) {
            setEditBatch(null);
            fetchBatches();
        }
    };

    const handleDelete = (eventName) => {
        setDeleteModal({ open: true, eventName, type: 'batch' });
    };

    const handleClearAll = () => {
        setDeleteModal({ open: true, eventName: "ALL CERTIFICATES", type: 'all' });
    };

    const confirmDelete = async () => {
        try {
            const url = deleteModal.type === 'all'
                ? "/api/certificates?clearAll=true"
                : `/api/certificates?eventName=${encodeURIComponent(deleteModal.eventName)}&type=${encodeURIComponent(deleteModal.certType || 'session')}`;

            const res = await fetch(url, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.ok) {
                const result = await res.json();
                setStatus({ type: "success", message: result.message || "Deletion successful" });
                await fetchBatches();
                await fetchKahootBatches();
                setDeleteModal({ open: false, eventName: null, type: null });
            } else {
                const err = await res.json();
                setStatus({ type: "error", message: err.error || "Failed to delete" });
            }
        } catch (err) {
            console.error("DELETE_CONFIRM_ERROR:", err);
            alert("An error occurred during deletion.");
        }
    };

    // ── Kahoot submit handler ──────────────────────────────────────────────────
    const handleKahootSubmit = async (e) => {
        e.preventDefault();

        if (!kahootSessionName || !kahootSessionDate) {
            setKahootStatus({ type: "error", message: "Please fill in Session Name and Session Date." });
            return;
        }

        const filled = kahootWinners.filter(w => w.name.trim() && w.email.trim());
        if (filled.length === 0) {
            setKahootStatus({ type: "error", message: "Enter at least one winner's name and email." });
            return;
        }

        setKahootImporting(true);
        setKahootStatus(null);

        const formattedRecords = filled.map((w, i) => ({
            fullName: w.name.trim(),
            email: w.email.trim().toLowerCase(),
            eventName: kahootSessionName.trim(),
            description: "",
            type: "kahoot",
            position: i + 1,
            sessionDate: kahootSessionDate,
        }));

        try {
            const res = await fetch("/api/certificates", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ records: formattedRecords }),
            });

            if (res.ok) {
                setKahootStatus({ type: "success", message: `${formattedRecords.length} winner record(s) saved successfully!` });
                setKahootSessionName("");
                setKahootSessionDate("");
                setKahootWinners([{ name: "", email: "" }, { name: "", email: "" }, { name: "", email: "" }]);
                fetchKahootBatches();
            } else {
                const error = await res.json();
                setKahootStatus({ type: "error", message: error.error || "Failed to save records" });
            }
        } catch (err) {
            setKahootStatus({ type: "error", message: err.message || "Network error." });
        }
        setKahootImporting(false);
    };

    // ── Kahoot edit handlers ───────────────────────────────────────────────────
    const handleKahootEditOpen = async (batch) => {
        setKahootEditStatus(null);
        try {
            const res = await fetch(
                `/api/certificates?eventName=${encodeURIComponent(batch._id)}&type=kahoot`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const records = await res.json();

            const winners = [
                { name: "", email: "", position: 1 },
                { name: "", email: "", position: 2 },
                { name: "", email: "", position: 3 },
            ];
            if (Array.isArray(records)) {
                records.forEach(r => {
                    const idx = (r.position ?? 1) - 1;
                    if (idx >= 0 && idx < 3) {
                        winners[idx] = { name: r.fullName, email: r.email, position: r.position ?? idx + 1 };
                    }
                });
                const firstRecord = records[0];
                setKahootEditSessionDate(
                    firstRecord?.sessionDate
                        ? new Date(firstRecord.sessionDate).toISOString().slice(0, 10)
                        : ""
                );
            }

            setKahootEditWinners(winners);
            setKahootEditSessionName(batch._id);
            setEditingKahootBatch(batch._id);
        } catch {
            setKahootEditStatus({ type: "error", message: "Failed to load batch records." });
        }
    };

    const handleKahootEditSubmit = async (e) => {
        e.preventDefault();
        if (!kahootEditSessionName || !kahootEditSessionDate) {
            setKahootEditStatus({ type: "error", message: "Session Name and Date are required." });
            return;
        }

        const filled = kahootEditWinners.filter(w => w.name.trim() && w.email.trim());
        if (filled.length === 0) {
            setKahootEditStatus({ type: "error", message: "Enter at least one winner's name and email." });
            return;
        }

        setKahootEditSaving(true);
        setKahootEditStatus(null);

        try {
            // If the session name changed, delete the old batch first
            if (kahootEditSessionName.trim() !== editingKahootBatch) {
                await fetch(
                    `/api/certificates?eventName=${encodeURIComponent(editingKahootBatch)}&type=kahoot`,
                    { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }
                );
            }

            const formattedRecords = filled.map((w, i) => ({
                fullName: w.name.trim(),
                email: w.email.trim().toLowerCase(),
                eventName: kahootEditSessionName.trim(),
                description: "",
                type: "kahoot",
                position: w.position ?? i + 1,
                sessionDate: kahootEditSessionDate,
            }));

            const res = await fetch("/api/certificates", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ records: formattedRecords }),
            });

            if (res.ok) {
                setKahootEditStatus({ type: "success", message: "Batch updated successfully!" });
                setEditingKahootBatch(null);
                fetchKahootBatches();
            } else {
                const err = await res.json();
                setKahootEditStatus({ type: "error", message: err.error || "Failed to update batch." });
            }
        } catch (err) {
            setKahootEditStatus({ type: "error", message: err.message || "Network error." });
        }
        setKahootEditSaving(false);
    };

    return (
        <AdminLayout>
            <div className="space-y-6">
                <div role="tablist" aria-label="Certificate sections" className="flex flex-wrap gap-2 border-b border-white/[0.06] pb-4">
                    {[["session", "Session certificates"], ["kahoot", "Kahoot winners"], ["designs", "Designs / Templates"]].map(([key, label]) => (
                        <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === key ? "bg-blue-600 text-white" : "bg-white/[0.04] text-gray-400 hover:text-white"}`}>
                            {label}
                        </button>
                    ))}
                </div>

                {/* Status Message */}
                {status && (
                    <div className={`p-4 rounded-xl flex items-start gap-3 border ${status.type === "success"
                        ? "bg-green-500/10 border-green-500/20 text-green-400"
                        : "bg-red-500/10 border-red-500/20 text-red-400"
                        }`}>
                        {status.type === "success" ? <CheckCircle className="w-5 h-5 mt-0.5" /> : <XCircle className="w-5 h-5 mt-0.5" />}
                        <div>
                            <p className="text-sm font-bold">{status.type === "success" ? "Success" : "Error"}</p>
                            <p className="text-xs opacity-80">{status.message}</p>
                        </div>
                    </div>
                )}

                <div className={tab === "session" ? "space-y-6" : "hidden"}>
                {/* Header */}
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-black text-white">Certificates Management</h2>
                            <p className="text-gray-500 text-sm mt-1">Manage event participant data and certificate access.</p>
                        </div>

                        <div className="flex items-center gap-3">
                            <label className={`flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 text-sm cursor-pointer ${missingDetails ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                <Upload className="w-4 h-4" />
                                {importing ? "Importing..." : "Upload Excel / CSV"}
                                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" disabled={importing || missingDetails} />
                            </label>
                        </div>
                    </div>

                    {/* Batch Settings */}
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white/[0.03] border border-white/[0.06] p-6 rounded-2xl">
                        <div className="md:col-span-2 lg:col-span-1 space-y-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Event Name (e.g. Workshop)</label>
                            <input
                                type="text"
                                placeholder="Short Title for Search Cards"
                                value={eventTitle}
                                onChange={(e) => setEventTitle(e.target.value)}
                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
                            />
                        </div>
                        <div className="md:col-span-2 lg:col-span-3 space-y-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Certificate Design <button type="button" onClick={() => setTab("designs")} className="normal-case tracking-normal text-blue-400">(add or edit designs)</button></label>
                            <select aria-label="Certificate Design" value={designKey} onChange={(e) => setDesignKey(e.target.value)}
                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50">
                                <option value="" className="bg-gray-900">{designs.find((t) => t.isDefault) ? `Default: ${designs.find((t) => t.isDefault).name}` : "Default: original design"}</option>
                                {designs.filter((t) => t.enabled !== false && !t.isDefault).map((t) => <option key={t.key} value={t.key} className="bg-gray-900">{t.name}</option>)}
                            </select>
                        </div>
                        <div className="md:col-span-2 lg:col-span-2 space-y-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Certificate Description / Main Text</label>
                            <textarea
                                rows="3"
                                placeholder={defaultWording || 'for attending the Session: "...", conducted by ..., organized by ...'}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium resize-none"
                            />
                        </div>
                        {needsSpeaker(wording) && (
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Speaker Name</label>
                                <input type="text" aria-label="Speaker Name" value={speakerName} onChange={(e) => setSpeakerName(e.target.value)}
                                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
                            </div>
                        )}
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Signatory Name (Lead / Patron)</label>
                            <input
                                type="text"
                                placeholder="e.g. Mazhar Ahmad  (or leave blank for CSS event)"
                                value={rightSignature}
                                onChange={(e) => setRightSignature(e.target.value)}
                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Role Label (optional — signature match)</label>
                            <input
                                type="text"
                                placeholder="Leave empty → President left, Patron right"
                                value={roleLead}
                                onChange={(e) => setRoleLead(e.target.value)}
                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-widest text-gray-500 opacity-40">President (Fixed)</label>
                            <div className="w-full bg-white/[0.02] border border-white/5 rounded-xl px-4 py-2.5 text-sm text-gray-600 font-medium">
                                Mazhar Ahmad
                            </div>
                        </div>

                        <div className="md:col-span-2 lg:col-span-3">
                            <SignatoryPicker onPick={(s) => { setRightSignature(s.name); setRoleLead(s.title); setLeadSignatureUrl(s.signatureUrl); }} />
                        </div>

                        <div className="md:col-span-2 lg:col-span-3">
                            <ImageUpload
                                label="Lead / Organizer Signature (Overrides Auto-Match)"
                                value={leadSignatureUrl}
                                onChange={setLeadSignatureUrl}
                            />
                            <p className="text-[10px] text-blue-400 mt-2 italic px-2">
                                * Leave Role empty for the default pair: President left + Patron (Dr Waheed) right. Otherwise auto-match: &quot;<span className="text-green-400 font-semibold">SE Club Lead</span>&quot; → SE signature &nbsp;|&nbsp; &quot;<span className="text-green-400 font-semibold">AI Club Lead</span>&quot; → AI signature &nbsp;|&nbsp; &quot;<span className="text-green-400 font-semibold">Trainer</span>&quot; / &quot;<span className="text-green-400 font-semibold">Speaker</span>&quot; → Trainer signature &nbsp;|&nbsp; &quot;<span className="text-green-400 font-semibold">Patron</span>&quot; → Patron signature. Upload an image here only to override.
                            </p>
                        </div>
                        <p className="md:col-span-2 lg:col-span-3 text-[10px] text-gray-500 italic">
                            * These details will be assigned to every student in the uploaded CSV.
                        </p>
                    </div>
                </div>

                {editBatch && (
                    <div className="bg-white/[0.03] border border-blue-500/20 p-6 rounded-2xl space-y-4">
                        <h3 className="text-sm font-bold text-white">Edit batch: <span className="text-blue-300">{editBatch._id}</span></h3>
                        <textarea rows="3" aria-label="Description" value={editBatch.description}
                            onChange={(e) => setEditBatch({ ...editBatch, description: e.target.value })}
                            className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white" />
                        <SignatoryPicker onPick={(s) => setEditBatch({ ...editBatch, rightSignatureName: s.name, rightSignatureRole: s.title, leadSignatureUrl: s.signatureUrl })} />
                        <div className="grid md:grid-cols-2 gap-4">
                            {[["rightSignatureName", "Signatory name"], ["rightSignatureRole", "Role label"]].map(([key, label]) => (
                                <input key={key} aria-label={label} placeholder={label} value={editBatch[key]}
                                    onChange={(e) => setEditBatch({ ...editBatch, [key]: e.target.value })}
                                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white" />
                            ))}
                        </div>
                        <div className="flex gap-3">
                            <button onClick={saveBatch} className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-2.5 rounded-xl text-sm">Save batch</button>
                            <button onClick={() => setEditBatch(null)} className="text-gray-400 text-sm">Cancel</button>
                        </div>
                    </div>
                )}

                {/* Grouped Table */}
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <h3 className="text-sm font-bold text-white px-2">Uploaded Event Batches</h3>
                            <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-1 rounded-full uppercase tracking-tighter">
                                {batches.length} Event(s) Found
                            </span>
                        </div>

                        <button
                            onClick={handleClearAll}
                            className="text-[10px] font-bold text-red-400/60 hover:text-red-400 flex items-center gap-2 transition-colors px-3 py-1 bg-red-500/5 hover:bg-red-500/10 rounded-lg border border-red-500/10"
                        >
                            <Trash2 className="w-3 h-3" />
                            Clear All Certificates
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Event Title</th>
                                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Students</th>
                                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Description Preview</th>
                                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Lead Info</th>
                                    <th className="text-right px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="p-12 text-center">
                                            <div className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />
                                        </td>
                                    </tr>
                                ) : batches.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="p-12 text-center text-gray-500">
                                            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                            No certificate batches found.
                                        </td>
                                    </tr>
                                ) : (
                                    batches.map((batch) => (
                                        <tr key={batch._id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="text-white font-bold">{batch._id}</span>
                                                    <span className="text-[10px] text-gray-500">Updated: {new Date(batch.lastUpdated).toLocaleDateString()}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="bg-blue-500/10 text-blue-400 text-[10px] font-bold px-3 py-1 rounded-full border border-blue-500/20">
                                                    {batch.count} Students
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 max-w-[250px]">
                                                <p className="text-gray-400 text-xs line-clamp-1 italic">
                                                    {batch.description}
                                                </p>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="text-white text-xs font-semibold">{batch.rightSignatureName}</span>
                                                    <span className="text-gray-500 text-[10px] leading-tight">{batch.rightSignatureRole}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => setEditBatch({ _id: batch._id, description: batch.description || "", rightSignatureName: batch.rightSignatureName || "", rightSignatureRole: batch.rightSignatureRole || "", leadSignatureUrl: batch.leadSignatureUrl || "" })}
                                                    className="p-2 rounded-lg hover:bg-blue-500/10 text-gray-400 hover:text-blue-400 transition-colors text-xs font-bold ml-auto block"
                                                >
                                                    Edit Batch
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(batch._id)}
                                                    className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors flex items-center gap-2 text-xs font-bold ml-auto"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    <span className="hidden md:inline">Delete Batch</span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Instructions Card */}
                <div className="bg-blue-600/5 border border-blue-600/20 rounded-2xl p-6 flex gap-4">
                    <FileText className="w-6 h-6 text-blue-500 flex-shrink-0" />
                    <div className="space-y-2">
                        <h4 className="text-white font-bold text-sm">CSV Import Instructions</h4>
                        <p className="text-gray-400 text-xs leading-relaxed">
                            Your CSV file only needs 2 columns: <br />
                            <code className="text-blue-400 bg-blue-400/10 px-1 rounded">Name</code> and <code className="text-blue-400 bg-blue-400/10 px-1 rounded">Email</code>. <br />
                            The certificate text and signatures are set above for the whole batch.
                        </p>
                    </div>
                </div>

                </div>

                {/* ── KAHOOT WINNERS SECTION ─────────────────────────────────────────── */}
                <div className={tab === "kahoot" ? "" : "hidden"}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-8 h-8 bg-yellow-500/10 rounded-xl flex items-center justify-center">
                            <Trophy className="w-4 h-4 text-yellow-400" />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-white">Kahoot Winners</h2>
                            <p className="text-gray-500 text-sm mt-0.5">Enter top-3 winners per session. Certificate text is auto-generated.</p>
                        </div>
                    </div>

                    {/* Kahoot Form */}
                    <form onSubmit={handleKahootSubmit}>
                        <div className="bg-white/[0.03] border border-white/[0.06] p-6 rounded-2xl mb-6 space-y-6">
                            {/* Session Details */}
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Session Name</label>
                                    <input
                                        type="text"
                                        placeholder='e.g. Turn Your Skills Into Income'
                                        value={kahootSessionName}
                                        onChange={(e) => setKahootSessionName(e.target.value)}
                                        className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Session Date</label>
                                    <input
                                        type="date"
                                        value={kahootSessionDate}
                                        onChange={(e) => setKahootSessionDate(e.target.value)}
                                        className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Winner Inputs */}
                            <div className="space-y-4">
                                {["🥇 1st Place", "🥈 2nd Place", "🥉 3rd Place"].map((label, i) => (
                                    <div key={i} className="grid md:grid-cols-2 gap-4 p-4 bg-white/[0.02] border border-white/[0.05] rounded-xl">
                                        <div className="md:col-span-2">
                                            <span className="text-xs font-black uppercase tracking-widest text-yellow-400">{label}</span>
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Full Name</label>
                                            <input
                                                type="text"
                                                placeholder="Winner's full name"
                                                value={kahootWinners[i].name}
                                                onChange={(e) => {
                                                    const updated = [...kahootWinners];
                                                    updated[i] = { ...updated[i], name: e.target.value };
                                                    setKahootWinners(updated);
                                                }}
                                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Email</label>
                                            <input
                                                type="email"
                                                placeholder="winner@example.com"
                                                value={kahootWinners[i].email}
                                                onChange={(e) => {
                                                    const updated = [...kahootWinners];
                                                    updated[i] = { ...updated[i], email: e.target.value };
                                                    setKahootWinners(updated);
                                                }}
                                                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={kahootImporting}
                                    className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-black font-black px-8 py-3 rounded-xl transition-all shadow-lg shadow-yellow-500/20 text-sm uppercase tracking-widest"
                                >
                                    <Trophy className="w-4 h-4" />
                                    {kahootImporting ? "Saving..." : "Save Winners"}
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Kahoot Status */}
                    {kahootStatus && (
                        <div className={`p-4 rounded-xl flex items-start gap-3 border mb-4 ${kahootStatus.type === "success"
                            ? "bg-green-500/10 border-green-500/20 text-green-400"
                            : "bg-red-500/10 border-red-500/20 text-red-400"
                            }`}>
                            {kahootStatus.type === "success" ? <CheckCircle className="w-5 h-5 mt-0.5" /> : <XCircle className="w-5 h-5 mt-0.5" />}
                            <div>
                                <p className="text-sm font-bold">{kahootStatus.type === "success" ? "Success" : "Error"}</p>
                                <p className="text-xs opacity-80">{kahootStatus.message}</p>
                            </div>
                        </div>
                    )}

                    {/* Kahoot Batches Table */}
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden">
                        <div className="p-4 border-b border-white/[0.06] flex items-center gap-3">
                            <h3 className="text-sm font-bold text-white px-2">Uploaded Kahoot Winner Batches</h3>
                            <span className="text-[10px] text-gray-500 bg-white/5 px-2 py-1 rounded-full uppercase tracking-tighter">
                                {kahootBatches.length} Session(s)
                            </span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                                        <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Session Name</th>
                                        <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Winners</th>
                                        <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Last Updated</th>
                                        <th className="text-right px-6 py-4 text-xs font-bold uppercase tracking-widest text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {kahootLoading ? (
                                        <tr>
                                            <td colSpan="4" className="p-12 text-center">
                                                <div className="w-6 h-6 border-2 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin mx-auto" />
                                            </td>
                                        </tr>
                                    ) : kahootBatches.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" className="p-12 text-center text-gray-500">
                                                <Trophy className="w-8 h-8 mx-auto mb-2 opacity-20" />
                                                No kahoot winner batches yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        kahootBatches.map((batch) => (
                                            <tr key={batch._id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <Trophy className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                                                        <span className="text-white font-bold">{batch._id}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="bg-yellow-500/10 text-yellow-400 text-[10px] font-bold px-3 py-1 rounded-full border border-yellow-500/20">
                                                        {batch.count} Winner(s)
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-gray-500 text-xs">{new Date(batch.lastUpdated).toLocaleDateString()}</span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => handleKahootEditOpen(batch)}
                                                            className="p-2 rounded-lg hover:bg-yellow-500/10 text-gray-400 hover:text-yellow-400 transition-colors flex items-center gap-2 text-xs font-bold"
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                            <span className="hidden md:inline">Edit Batch</span>
                                                        </button>
                                                        <button
                                                            onClick={() => setDeleteModal({ open: true, eventName: batch._id, type: 'batch', certType: 'kahoot' })}
                                                            className="p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-colors flex items-center gap-2 text-xs font-bold"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                            <span className="hidden md:inline">Delete Batch</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Kahoot Edit Panel */}
                    {editingKahootBatch && (
                        <div className="mt-6 bg-yellow-500/5 border border-yellow-500/20 rounded-2xl overflow-hidden">
                            <div className="p-4 border-b border-yellow-500/20 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Pencil className="w-4 h-4 text-yellow-400" />
                                    <h3 className="text-sm font-bold text-white">
                                        Editing: <span className="text-yellow-400">{editingKahootBatch}</span>
                                    </h3>
                                </div>
                                <button
                                    onClick={() => { setEditingKahootBatch(null); setKahootEditStatus(null); }}
                                    className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <form onSubmit={handleKahootEditSubmit} className="p-6 space-y-6">
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Session Name</label>
                                        <input
                                            type="text"
                                            value={kahootEditSessionName}
                                            onChange={(e) => setKahootEditSessionName(e.target.value)}
                                            className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Session Date</label>
                                        <input
                                            type="date"
                                            value={kahootEditSessionDate}
                                            onChange={(e) => setKahootEditSessionDate(e.target.value)}
                                            className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {["🥇 1st Place", "🥈 2nd Place", "🥉 3rd Place"].map((label, i) => (
                                        <div key={i} className="grid md:grid-cols-2 gap-4 p-4 bg-white/[0.02] border border-white/[0.05] rounded-xl">
                                            <div className="md:col-span-2">
                                                <span className="text-xs font-black uppercase tracking-widest text-yellow-400">{label}</span>
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Full Name</label>
                                                <input
                                                    type="text"
                                                    placeholder="Winner's full name"
                                                    value={kahootEditWinners[i].name}
                                                    onChange={(e) => {
                                                        const updated = [...kahootEditWinners];
                                                        updated[i] = { ...updated[i], name: e.target.value };
                                                        setKahootEditWinners(updated);
                                                    }}
                                                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Email</label>
                                                <input
                                                    type="email"
                                                    placeholder="winner@example.com"
                                                    value={kahootEditWinners[i].email}
                                                    onChange={(e) => {
                                                        const updated = [...kahootEditWinners];
                                                        updated[i] = { ...updated[i], email: e.target.value };
                                                        setKahootEditWinners(updated);
                                                    }}
                                                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-medium"
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {kahootEditStatus && (
                                    <div className={`p-4 rounded-xl flex items-start gap-3 border ${kahootEditStatus.type === "success"
                                        ? "bg-green-500/10 border-green-500/20 text-green-400"
                                        : "bg-red-500/10 border-red-500/20 text-red-400"
                                        }`}>
                                        {kahootEditStatus.type === "success" ? <CheckCircle className="w-5 h-5 mt-0.5" /> : <XCircle className="w-5 h-5 mt-0.5" />}
                                        <div>
                                            <p className="text-sm font-bold">{kahootEditStatus.type === "success" ? "Success" : "Error"}</p>
                                            <p className="text-xs opacity-80">{kahootEditStatus.message}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => { setEditingKahootBatch(null); setKahootEditStatus(null); }}
                                        className="px-6 py-2.5 rounded-xl text-sm font-bold text-gray-400 hover:text-white border border-white/10 hover:border-white/20 transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={kahootEditSaving}
                                        className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-black font-black px-8 py-2.5 rounded-xl transition-all shadow-lg shadow-yellow-500/20 text-sm uppercase tracking-widest"
                                    >
                                        <Trophy className="w-4 h-4" />
                                        {kahootEditSaving ? "Saving..." : "Save Changes"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                </div>

                {/* ── SPECIAL EVENT / COLLABORATION TEMPLATES ────────────── */}
                <div className={tab === "designs" ? "" : "hidden"}>
                    <TemplateManager onTemplatesChange={setDesigns} />
                </div>
            </div>

            <ConfirmModal
                isOpen={deleteModal.open}
                onClose={() => setDeleteModal({ open: false, eventName: null, type: null })}
                onConfirm={confirmDelete}
                title={deleteModal.type === 'all' ? "Clear All Database Records" : "Delete Event Batch"}
                message={deleteModal.type === 'all'
                    ? "ARE YOU SURE? This will permanently delete EVERY certificate record in the entire database. This action cannot be undone."
                    : `Are you sure you want to delete the entire batch for "${deleteModal.eventName}"? This will remove all student records belonging to this event.`
                }
            />
        </AdminLayout>
    );
}
