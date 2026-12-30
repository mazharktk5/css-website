"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Fills a certificate's right-hand signature from a saved signatory.
export default function SignatoryPicker({ onPick }) {
    const [list, setList] = useState([]);

    useEffect(() => {
        fetch("/api/signatories", { headers: { Authorization: `Bearer ${localStorage.getItem("admin_token")}` } })
            .then((res) => (res.ok ? res.json() : []))
            .then(setList)
            .catch(() => {});
    }, []);

    return (
        <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-widest text-gray-500">
                Saved club lead <Link href="/admin/signatories" className="normal-case tracking-normal text-blue-400">(manage)</Link>
            </label>
            <select
                value=""
                onChange={(e) => {
                    const picked = list.find((s) => s._id === e.target.value);
                    if (picked) onPick(picked);
                }}
                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
                <option value="" className="bg-gray-900">Choose to fill name, role and signature…</option>
                {list.map((s) => <option key={s._id} value={s._id} className="bg-gray-900">{s.name} — {s.title}</option>)}
            </select>
        </div>
    );
}
