"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, Eye, Move } from "lucide-react";
import ImageUpload from "@/components/Admin/ImageUpload";
import CustomCertificateCanvas from "@/components/Certificates/CustomCertificateCanvas";
import { FONTS, familyOf } from "@/lib/certificates/style";
import { fillPlaceholders, toRuns } from "@/lib/certificates/text.mjs";

const SAMPLE = {
    fullName: "Qazi Farhan Ahmad",
    description:
        'for participating in "TechRise 2026 — Innovation Challenge", organized by the Computing Students Society in collaboration with the Department of Computer Science.',
};

const noop = () => {};

const SAMPLE_VALUES = { name: SAMPLE.fullName, event: "Intro to AI", speaker: "Dr. Ayesha Khan" };
const NAME_SHIFT = { left: "0%", center: "-50%", right: "-100%" };

const clamp01 = (v) => Math.min(0.98, Math.max(0.02, v));

const DEFAULT_LAYOUT = {
    name: { x: 0.5, y: 0.45, size: 0.055, weight: "bold" },
    description: { enabled: true, x: 0.5, y: 0.56, maxWidth: 0.65, lineHeight: 0.038, size: 0.022 },
    signatures: [],
};

export default function TemplateDragEditor({ backgroundUrl, layout, onChange }) {
    const boxRef = useRef(null);
    const dragRef = useRef(null);
    const [boxW, setBoxW] = useState(0);
    const [nat, setNat] = useState(null);
    const [showPreview, setShowPreview] = useState(true);

    const L = layout && layout.name ? layout : DEFAULT_LAYOUT;

    useEffect(() => {
        const el = boxRef.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setBoxW(el.getBoundingClientRect().width));
        ro.observe(el);
        setBoxW(el.getBoundingClientRect().width);
        return () => ro.disconnect();
    }, []);

    const boxH = nat && boxW ? (boxW * nat.h) / nat.w : 0;

    const patch = (part, values) => {
        onChange({
            ...L,
            [part]: { ...(L[part] || {}), ...values },
        });
    };

    const patchSlot = (index, values) => {
        const signatures = (L.signatures || []).map((s, i) =>
            i === index ? { ...s, ...values } : s
        );
        onChange({ ...L, signatures });
    };

    const patchLogo = (index, values) =>
        onChange({ ...L, logos: (L.logos || []).map((l, i) => (i === index ? { ...l, ...values } : l)) });

    const addSlot = () => {
        onChange({
            ...L,
            signatures: [
                ...(L.signatures || []),
                { x: 0.72, y: 0.83, width: 0.18, source: "upload", imageUrl: "", label: "" },
            ],
        });
    };

    const removeSlot = (index) => {
        const signatures = (L.signatures || []).filter((_, i) => i !== index);
        onChange({ ...L, signatures });
    };

    // Role label: use the saved layout position when set, otherwise
    // auto-place under the right-side signature (lead slot or upload on
    // the right half) until the user drags it somewhere.
    const autoRoleSlot = (L.signatures || []).find(
        (s) => s && (s.source === "lead" || (s.source === "upload" && s.x > 0.5))
    );
    const roleL = {
        enabled: true,
        x: autoRoleSlot ? autoRoleSlot.x : 0.72,
        y: autoRoleSlot ? Math.min(autoRoleSlot.y + 0.014, 0.97) : 0.85,
        size: 0.018,
        ...(L.roleLabel || {}),
    };

    // ── Drag handling (pointer capture → fraction coords) ────────────────
    const startDrag = (e, type, index = null) => {
        if (!boxRef.current) return;
        e.preventDefault();
        e.stopPropagation();
        const rect = boxRef.current.getBoundingClientRect();
        const px = clamp01((e.clientX - rect.left) / rect.width);
        const py = clamp01((e.clientY - rect.top) / rect.height);
        // Grab offset: keep the element under the cursor (no jump on
        // pointerdown) regardless of anchor (bottom/top anchored).
        const target =
            type === "logo" ? L.logos[index] : type === "slot" ? L.signatures[index] : type === "roleLabel" ? roleL : (L[type] || {});
        dragRef.current = { type, index, dx: px - (target.x ?? 0.5), dy: py - (target.y ?? 0.5) };
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const moveDrag = (e) => {
        const d = dragRef.current;
        if (!d || !boxRef.current) return;
        const rect = boxRef.current.getBoundingClientRect();
        const x = clamp01((e.clientX - rect.left) / rect.width - d.dx);
        const y = clamp01((e.clientY - rect.top) / rect.height - d.dy);
        if (d.type === "name") patch("name", { x, y });
        else if (d.type === "description") patch("description", { x, y });
        else if (d.type === "roleLabel") patch("roleLabel", { x, y });
        else if (d.type === "logo") patchLogo(d.index, { x, y });
        else patchSlot(d.index, { x, y });
    };

    const endDrag = (e) => {
        dragRef.current = null;
        try {
            e.currentTarget.releasePointerCapture(e.pointerId);
        } catch { /* pointer already released */ }
    };

    const dragHandlers = (type, index = null) => ({
        onPointerDown: (e) => startDrag(e, type, index),
        onPointerMove: moveDrag,
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
    });

    const namePx = L.name.size * boxW;
    const sampleDescription = fillPlaceholders(L.description?.text || SAMPLE.description, SAMPLE_VALUES);
    const descPx = (L.description?.size ?? 0.022) * boxW;
    const descLineH = (L.description?.lineHeight ?? 0.038) * boxH;

    return (
        <div className="space-y-4">
            {/* Side-by-side: drag target + live render (re-renders on every change) */}
            <div className={`grid gap-4 items-start ${backgroundUrl && showPreview ? "lg:grid-cols-2" : ""}`}>
            {/* ── Editable canvas ─────────────────────────────────────────── */}
            <div
                ref={boxRef}
                className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-100 select-none touch-none"
                style={nat ? { aspectRatio: `${nat.w} / ${nat.h}` } : undefined}
            >
                {backgroundUrl ? (
                    <img
                        src={backgroundUrl}
                        alt="Certificate background"
                        className="absolute inset-0 w-full h-full object-contain"
                        onLoad={(e) => setNat({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
                        draggable={false}
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 uppercase tracking-widest">
                        Upload a background to start placing elements
                    </div>
                )}

                {backgroundUrl && boxW > 0 && (
                    <>
                        {/* Name (draggable) */}
                        <div
                            {...dragHandlers("name")}
                            className="absolute cursor-move rounded hover:outline hover:outline-2 hover:outline-blue-500/70 outline-offset-2"
                            style={{
                                left: `${L.name.x * 100}%`,
                                top: `${L.name.y * 100}%`,
                                transform: `translate(${NAME_SHIFT[L.name.align || "center"]}, -100%)`,
                                fontSize: `${namePx}px`,
                                fontWeight: L.name.weight === "bold" ? 700 : 400,
                                color: L.name.color || "#1e293b",
                                fontFamily: familyOf(L.name.font),
                                whiteSpace: "nowrap",
                                lineHeight: 1.1,
                            }}
                            title="Drag to position the name"
                        >
                            {SAMPLE.fullName}
                        </div>

                        {/* Description (draggable) */}
                        {L.description?.enabled !== false && boxH > 0 && (
                            <div
                                {...dragHandlers("description")}
                                className="absolute cursor-move rounded border border-dashed border-blue-400/70 bg-white/70 hover:outline hover:outline-2 hover:outline-blue-500/70 outline-offset-2"
                                style={{
                                    left: `${L.description.x * 100}%`,
                                    top: `${L.description.y * boxH - descPx}px`,
                                    transform: "translateX(-50%)",
                                    width: `${(L.description.maxWidth ?? 0.65) * 100}%`,
                                    fontSize: `${descPx}px`,
                                    lineHeight: `${descLineH}px`,
                                    fontWeight: 500,
                                    color: L.description.color || "#334155",
                                    fontFamily: familyOf(L.description.font),
                                    textAlign: L.description.align || "center",
                                }}
                                title="Drag to position the description"
                            >
                                {toRuns(sampleDescription).map((r, i) => <span key={i} style={{ fontWeight: r.bold ? 700 : 500 }}>{r.word} </span>)}
                            </div>
                        )}

                        {/* Role label (draggable) — e.g. Patron under the right signature */}
                        {roleL.enabled !== false && (
                            <div
                                {...dragHandlers("roleLabel")}
                                className="absolute cursor-move rounded hover:outline hover:outline-2 hover:outline-blue-500/70 outline-offset-2"
                                style={{
                                    left: `${roleL.x * 100}%`,
                                    top: `${roleL.y * 100}%`,
                                    transform: "translate(-50%, -50%)",
                                    fontSize: `${roleL.size * boxW}px`,
                                    fontWeight: 700,
                                    color: "#0f172a",
                                    fontFamily: "sans-serif",
                                    whiteSpace: "nowrap",
                                    lineHeight: 1.1,
                                    zIndex: 20,
                                }}
                                title="Drag to position the role label (shows the role or Patron)"
                            >
                                Patron
                            </div>
                        )}

                        {/* Partner logos (draggable) */}
                        {(L.logos || []).map((logo, i) => (
                            <div key={`logo-${i}`} {...dragHandlers("logo", i)} className="absolute cursor-move"
                                style={{ left: `${logo.x * 100}%`, top: `${logo.y * 100}%`, transform: "translate(-50%, -50%)", width: `${logo.width * 100}%` }}
                                title={`Drag to position logo ${i + 1}`}>
                                {logo.imageUrl
                                    ? <img src={logo.imageUrl} alt="" className="w-full h-auto pointer-events-none" draggable={false} />
                                    : <div className="w-full h-10 border-2 border-dashed border-purple-400 rounded text-[10px] font-bold text-purple-600 flex items-center justify-center">Logo</div>}
                            </div>
                        ))}

                        {/* Signature slots (draggable) */}
                        {(L.signatures || []).map((slot, i) => (
                            <div
                                key={i}
                                {...dragHandlers("slot", i)}
                                className="absolute cursor-move"
                                style={{
                                    left: `${slot.x * 100}%`,
                                    top: `${slot.y * 100}%`,
                                    transform: "translate(-50%, -100%)",
                                    width: `${slot.width * 100}%`,
                                }}
                                title={`Drag to position signature ${i + 1}`}
                            >
                                {slot.source === "upload" && slot.imageUrl ? (
                                    <img
                                        src={slot.imageUrl}
                                        alt=""
                                        className="w-full h-auto rounded pointer-events-none"
                                        draggable={false}
                                    />
                                ) : slot.source === "none" ? (
                                    <div className="w-full h-6 border border-dashed border-slate-400 rounded" />
                                ) : (
                                    <div className="w-full h-16 sm:h-20 border-2 border-blue-400/80 bg-blue-500/10 rounded flex items-center justify-center text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-700 pointer-events-none">
                                        {slot.source === "president" ? "President" : "Lead"}
                                    </div>
                                )}
                            </div>
                        ))}
                    </>
                )}
            </div>

            {/* ── Live render — updates as you drag / adjust ──────────────── */}
            {backgroundUrl && showPreview && (
                <div className="bg-white rounded-2xl p-4 shadow-xl">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                        Live render — what the certificate will look like
                    </p>
                    <CustomCertificateCanvas
                        fullName={SAMPLE.fullName}
                        description={L.description?.enabled === false ? "" : sampleDescription}
                        leftSignatureName="Mazhar Ahmad"
                        presidentSignatureUrl="/images/signature/president_mazhar.jpeg"
                        rightSignatureName="Dr Waheed ur Rehman"
                        rightSignatureRole="Patron"
                        leadSignatureUrl=""
                        code="CSS-2026-PREVIEW2"
                        templateSnapshot={{ backgroundUrl, layout: L }}
                        isPreview={true}
                        onReady={noop}
                    />
                </div>
            )}
            </div>

            {/* ── Live render toggle ──────────────────────────────────────── */}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={() => setShowPreview(v => !v)}
                    disabled={!backgroundUrl}
                    className="flex items-center gap-2 px-4 py-2.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-xl text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <Eye className="w-4 h-4" />
                    {showPreview ? "Hide live render" : "Show live render"}
                </button>
                <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
                    <Move className="w-3.5 h-3.5" /> Drag blocks directly on the image — positions are saved as percentages, so any image size works.
                </span>
            </div>

            {/* ── Controls ────────────────────────────────────────────────── */}
            <div className="grid md:grid-cols-2 gap-4">
                {/* Name + description sizing */}
                <div className="space-y-3 bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                        Text Blocks <span className="normal-case tracking-normal font-medium text-gray-500">(drag them on the image)</span>
                    </p>
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                        <span className="w-24 text-xs uppercase tracking-wider text-gray-500">Name style</span>
                        <select
                            value={L.name.weight === "normal" ? "normal" : "bold"}
                            onChange={(e) => patch("name", { weight: e.target.value })}
                            className="flex-1 bg-white/[0.05] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        >
                            <option value="bold">Bold</option>
                            <option value="normal">Regular</option>
                        </select>
                    </label>
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                        <span className="w-24 text-xs uppercase tracking-wider text-gray-500">Name size</span>
                        <input
                            type="range" min="0.02" max="0.09" step="0.002"
                            value={L.name.size}
                            onChange={(e) => patch("name", { size: Number(e.target.value) })}
                            className="flex-1 accent-blue-500"
                        />
                        <span className="w-10 text-right text-xs text-gray-400">{(L.name.size * 100).toFixed(1)}%</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                        <span className="w-24 text-xs uppercase tracking-wider text-gray-500 flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={L.description?.enabled !== false}
                                onChange={(e) => patch("description", { enabled: e.target.checked })}
                                className="accent-blue-500"
                            />
                            Desc
                        </span>
                        <input
                            type="range" min="0.012" max="0.04" step="0.001"
                            value={L.description?.size ?? 0.022}
                            onChange={(e) => patch("description", { size: Number(e.target.value) })}
                            disabled={L.description?.enabled === false}
                            className="flex-1 accent-blue-500 disabled:opacity-40"
                        />
                        <span className="w-10 text-right text-xs text-gray-400">{((L.description?.size ?? 0.022) * 100).toFixed(1)}%</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                        <span className="w-24 text-xs uppercase tracking-wider text-gray-500">Desc width</span>
                        <input
                            type="range" min="0.3" max="0.95" step="0.01"
                            value={L.description?.maxWidth ?? 0.65}
                            onChange={(e) => patch("description", { maxWidth: Number(e.target.value) })}
                            disabled={L.description?.enabled === false}
                            className="flex-1 accent-blue-500 disabled:opacity-40"
                        />
                        <span className="w-10 text-right text-xs text-gray-400">{Math.round((L.description?.maxWidth ?? 0.65) * 100)}%</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                        <span className="w-24 text-xs uppercase tracking-wider text-gray-500">Desc lines</span>
                        <input
                            type="range" min="0.028" max="0.06" step="0.002"
                            value={L.description?.lineHeight ?? 0.038}
                            onChange={(e) => patch("description", { lineHeight: Number(e.target.value) })}
                            disabled={L.description?.enabled === false}
                            className="flex-1 accent-blue-500 disabled:opacity-40"
                        />
                        <span className="w-10 text-right text-xs text-gray-400">{((L.description?.lineHeight ?? 0.038) * 100).toFixed(1)}%</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                        <span className="w-24 text-xs uppercase tracking-wider text-gray-500 flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={roleL.enabled !== false}
                                onChange={(e) => patch("roleLabel", { enabled: e.target.checked })}
                                className="accent-blue-500"
                            />
                            Role
                        </span>
                        <input
                            type="range" min="0.008" max="0.03" step="0.001"
                            value={roleL.size}
                            onChange={(e) => patch("roleLabel", { size: Number(e.target.value) })}
                            disabled={roleL.enabled === false}
                            className="flex-1 accent-blue-500 disabled:opacity-40"
                        />
                        <span className="w-10 text-right text-xs text-gray-400">{(roleL.size * 100).toFixed(1)}%</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm text-gray-300">
                        <span className="w-24 text-xs uppercase tracking-wider text-gray-500">Role pos</span>
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                            X
                            <input
                                type="number" min="0" max="99.5" step="0.5"
                                value={Number((roleL.x * 100).toFixed(1))}
                                disabled={roleL.enabled === false}
                                onChange={(e) => {
                                    if (e.target.value === "") return;
                                    patch("roleLabel", { x: Math.min(0.995, Math.max(0.005, Number(e.target.value) / 100)) });
                                }}
                                className="w-16 bg-white/[0.05] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-40"
                            />
                        </span>
                        <span className="flex items-center gap-1 text-xs text-gray-400">
                            Y
                            <input
                                type="number" min="0" max="99.5" step="0.5"
                                value={Number((roleL.y * 100).toFixed(1))}
                                disabled={roleL.enabled === false}
                                onChange={(e) => {
                                    if (e.target.value === "") return;
                                    patch("roleLabel", { y: Math.min(0.995, Math.max(0.005, Number(e.target.value) / 100)) });
                                }}
                                className="w-16 bg-white/[0.05] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-40"
                            />
                        </span>
                        <span className="text-xs text-gray-500">% of image</span>
                    </label>
                </div>

                {/* Look of the text blocks */}
                <div className="space-y-3 bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Fonts, alignment and colour</p>
                    {[["name", "Name", "#1e293b"], ["description", "Description", "#334155"]].map(([part, label, color]) => (
                        <div key={part} className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
                            <span className="w-24 uppercase tracking-wider text-gray-500 text-[10px]">{label}</span>
                            <select aria-label={`${label} font`} value={L[part]?.font || "sans"} onChange={(e) => patch(part, { font: e.target.value })}
                                className="bg-gray-900 border border-white/[0.08] rounded-lg px-2 py-1.5 text-white">
                                {Object.entries(FONTS).map(([value, f]) => <option key={value} value={value}>{f.label}</option>)}
                            </select>
                            <select aria-label={`${label} alignment`} value={L[part]?.align || "center"} onChange={(e) => patch(part, { align: e.target.value })}
                                className="bg-gray-900 border border-white/[0.08] rounded-lg px-2 py-1.5 text-white">
                                <option value="left">Left</option>
                                <option value="center">Centre</option>
                                <option value="right">Right</option>
                            </select>
                            <input type="color" aria-label={`${label} colour`} value={L[part]?.color || color}
                                onChange={(e) => patch(part, { color: e.target.value })} className="w-9 h-8 bg-transparent" />
                        </div>
                    ))}
                    <label className="block space-y-1 text-xs text-gray-400">
                        <span className="uppercase tracking-wider text-gray-500 text-[10px]">Default description for this design</span>
                        <textarea rows="4" value={L.description?.text || ""} onChange={(e) => patch("description", { text: e.target.value })}
                            placeholder="for completing {Event Name} arranged by **Computing Students Society**, conducted by {Speaker Name}."
                            className="w-full bg-white/[0.05] border border-white/[0.08] rounded-lg px-3 py-2 text-white" />
                        <span className="block text-gray-500">{"{Name}, {Event Name} and {Speaker Name} are filled in automatically. **stars** make text bold."}</span>
                    </label>
                </div>

                {/* Partner logos */}
                <div className="space-y-3 bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Partner logos ({(L.logos || []).length})</p>
                        <button type="button" onClick={() => onChange({ ...L, logos: [...(L.logos || []), { imageUrl: "", x: 0.5, y: 0.12, width: 0.1 }] })}
                            className="flex items-center gap-1 text-xs font-bold text-blue-400 hover:text-blue-300">
                            <Plus className="w-3.5 h-3.5" /> Add logo
                        </button>
                    </div>
                    {(L.logos || []).map((logo, i) => (
                        <div key={i} className="space-y-2 bg-white/[0.04] border border-white/[0.07] rounded-lg p-3">
                            <ImageUpload label={`Logo ${i + 1} (transparent PNG works best)`} value={logo.imageUrl || ""} onChange={(url) => patchLogo(i, { imageUrl: url })} />
                            <label className="flex items-center gap-3 text-xs text-gray-400">
                                Size
                                <input type="range" min="0.04" max="0.3" step="0.005" value={logo.width} onChange={(e) => patchLogo(i, { width: Number(e.target.value) })} className="flex-1 accent-blue-500" />
                                <button type="button" onClick={() => onChange({ ...L, logos: L.logos.filter((_, j) => j !== i) })} className="text-red-400" title="Remove logo"><Trash2 className="w-3.5 h-3.5" /></button>
                            </label>
                        </div>
                    ))}
                </div>

                {/* Verification QR */}
                <div className="space-y-2 bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Verification QR position</p>
                    {[["x", "Left / right", 0.05, 0.95], ["y", "Up / down", 0.05, 0.93], ["size", "Size", 0.05, 0.16]].map(([key, label, min, max]) => (
                        <label key={key} className="flex items-center gap-3 text-xs text-gray-400">
                            <span className="w-24 uppercase tracking-wider text-gray-500 text-[10px]">{label}</span>
                            <input
                                type="range" min={min} max={max} step="0.005"
                                value={L.qr?.[key] ?? { x: 0.085, y: 0.82, size: 0.07 }[key]}
                                onChange={(e) => patch("qr", { [key]: Number(e.target.value) })}
                                className="flex-1 accent-blue-500"
                            />
                        </label>
                    ))}
                </div>

                {/* Signature slots */}
                <div className="space-y-3 bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                    <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                            Signature Slots ({(L.signatures || []).length})
                        </p>
                        <button
                            type="button"
                            onClick={addSlot}
                            className="flex items-center gap-1 text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
                        >
                            <Plus className="w-3.5 h-3.5" /> Add slot
                        </button>
                    </div>

                    {(L.signatures || []).length === 0 && (
                        <p className="text-xs text-gray-500 italic">
                            No signature slots yet. Add one for each signature line on your design.
                        </p>
                    )}

                    <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                        {(L.signatures || []).map((slot, i) => (
                            <div key={i} className="bg-white/[0.04] border border-white/[0.07] rounded-lg p-3 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                                        Slot {i + 1}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => removeSlot(i)}
                                        className="p-1 text-red-400 hover:text-red-300 transition-colors"
                                        title="Remove slot"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>

                                <select
                                    value={slot.source}
                                    onChange={(e) => patchSlot(i, { source: e.target.value })}
                                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                >
                                    <option value="upload">Upload signature image (direct)</option>
                                    <option value="lead">Lead / Organizer (auto-matched by role)</option>
                                    <option value="president">President (auto versioned)</option>
                                    <option value="none">None (label is baked into art)</option>
                                </select>

                                {slot.source === "upload" && (
                                    <ImageUpload
                                        label="Signature image"
                                        value={slot.imageUrl || ""}
                                        onChange={(url) => patchSlot(i, { imageUrl: url })}
                                    />
                                )}

                                <label className="flex items-center gap-3 text-xs text-gray-400">
                                    <span className="w-14 uppercase tracking-wider text-gray-500 text-[10px]">Width</span>
                                    <input
                                        type="range" min="0.08" max="0.35" step="0.01"
                                        value={slot.width}
                                        onChange={(e) => patchSlot(i, { width: Number(e.target.value) })}
                                        className="flex-1 accent-blue-500"
                                    />
                                    <span className="w-9 text-right text-gray-400">{Math.round(slot.width * 100)}%</span>
                                </label>

                                {slot.source !== "upload" && slot.source !== "none" && (
                                    <label className="flex items-center gap-2 text-xs text-gray-400">
                                        <span className="uppercase tracking-wider text-gray-500 text-[10px]">Fallback name</span>
                                        <input
                                            type="text"
                                            value={slot.label || ""}
                                            onChange={(e) => patchSlot(i, { label: e.target.value })}
                                            placeholder="cursive text if image missing"
                                            className="flex-1 bg-white/[0.05] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                        />
                                    </label>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
