"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import AdminLayout from "@/components/Admin/AdminLayout";
import ConfirmModal from "@/components/Admin/ConfirmModal";
import ImageUpload from "@/components/Admin/ImageUpload";
import { adminApi } from "@/lib/certificates/api";

const EMPTY = { name: "", title: "", signatureUrl: "" };
const input = "w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50";

export default function SignatoriesPage() {
    const [list, setList] = useState([]);
    const [form, setForm] = useState(EMPTY);
    const [editing, setEditing] = useState(null);
    const [removing, setRemoving] = useState(null);
    const [error, setError] = useState("");

    const load = useCallback(() => adminApi("/api/signatories").then(setList).catch((e) => setError(e.message)), []);
    useEffect(() => { load(); }, [load]);

    const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
    const reset = () => { setForm(EMPTY); setEditing(null); };

    const save = async (e) => {
        e.preventDefault();
        setError("");
        if (!form.signatureUrl) return setError("Upload a signature image");
        try {
            await adminApi(editing ? `/api/signatories/${editing}` : "/api/signatories", {
                method: editing ? "PUT" : "POST",
                body: form,
            });
            reset();
            load();
        } catch (err) {
            setError(err.message);
        }
    };

    const remove = async () => {
        try {
            await adminApi(`/api/signatories/${removing}`, { method: "DELETE" });
            load();
        } catch (err) {
            setError(err.message);
        }
        setRemoving(null);
    };

    return (
        <AdminLayout>
            <div className="space-y-6">
                <div>
                    <h2 className="text-xl font-black text-white">Club leads and signatories</h2>
                    <p className="text-gray-500 text-sm mt-1">Save each club lead once, then pick them when issuing certificates. The President is added automatically.</p>
                </div>
                {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

                <form onSubmit={save} className="grid md:grid-cols-2 gap-4 bg-white/[0.03] border border-white/[0.06] p-6 rounded-2xl">
                    <input className={input} placeholder="Name" required value={form.name} onChange={set("name")} />
                    <input className={input} placeholder="Title, e.g. AI Club Lead" required value={form.title} onChange={set("title")} />
                    <div className="md:col-span-2">
                        <ImageUpload label="Signature image" value={form.signatureUrl} onChange={(url) => setForm((f) => ({ ...f, signatureUrl: url }))} />
                    </div>
                    <div className="md:col-span-2 flex gap-3">
                        <button className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-2.5 rounded-xl text-sm">{editing ? "Save changes" : "Add signatory"}</button>
                        {editing && <button type="button" onClick={reset} className="text-gray-400 text-sm">Cancel</button>}
                    </div>
                </form>

                <ul className="space-y-2">
                    {list.map((s) => (
                        <li key={s._id} className="flex items-center gap-4 bg-white/[0.03] border border-white/[0.06] p-4 rounded-xl">
                            <div className="flex-1">
                                <p className="text-white font-bold text-sm">{s.name}</p>
                                <p className="text-gray-500 text-xs">{s.title}</p>
                            </div>
                            <button aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s._id); setForm({ name: s.name, title: s.title, signatureUrl: s.signatureUrl }); }} className="text-gray-400 hover:text-white"><Pencil className="w-4 h-4" /></button>
                            <button aria-label={`Delete ${s.name}`} onClick={() => setRemoving(s._id)} className="text-gray-400 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                        </li>
                    ))}
                </ul>
            </div>
            <ConfirmModal isOpen={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={remove} title="Delete signatory" message="Certificates already issued keep this signature." />
        </AdminLayout>
    );
}
