"use client";

import { useEffect, useState } from "react";
import CertificateCanvas from "@/components/Certificates/CertificateCanvas";
import KahootCertificateCanvas from "@/components/Certificates/KahootCertificateCanvas";
import CustomCertificateCanvas from "@/components/Certificates/CustomCertificateCanvas";

function Certificate({ record }) {
    if (record.type === "kahoot") {
        return <KahootCertificateCanvas {...record} sessionName={record.eventName} isPreview />;
    }
    if (record.type === "custom" && record.templateSnapshot?.backgroundUrl) {
        return <CustomCertificateCanvas {...record} isPreview />;
    }
    return <CertificateCanvas {...record} isPreview />;
}

export default function VerifyClient({ code }) {
    const [state, setState] = useState({ loading: true });

    useEffect(() => {
        fetch(`/api/certificates/verify/${encodeURIComponent(code)}`)
            .then(async (res) => {
                const data = await res.json();
                setState(res.ok ? { record: data } : { error: data.error });
            })
            .catch(() => setState({ error: "Verification failed, please try again." }));
    }, [code]);

    const record = state.record;

    return (
        <main className="min-h-screen bg-slate-50 pt-32 pb-24 px-6">
            <div className="max-w-3xl mx-auto space-y-6">
                <h1 className="text-3xl font-black text-slate-900">Certificate verification</h1>
                {state.loading && <p className="text-slate-500">Checking…</p>}
                {state.error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 font-bold text-red-700">{state.error}</p>}
                {record && (
                    <>
                        <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 font-bold text-green-800">
                            Valid — issued by the Computing Students Society
                        </p>
                        <dl className="grid sm:grid-cols-2 gap-4 text-sm">
                            {[
                                ["Recipient", record.fullName],
                                ["Event", record.eventName],
                                ["Issued", new Date(record.issueDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })],
                                ["ID", record.code],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-slate-400 uppercase text-xs font-bold">{label}</dt>
                                    <dd className="text-slate-900 font-semibold">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <Certificate record={record} />
                    </>
                )}
            </div>
        </main>
    );
}
