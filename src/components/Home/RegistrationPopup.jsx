"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Calendar, Bell, ArrowRight } from "lucide-react";

export default function RegistrationPopup() {
    const [popup, setPopup] = useState(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let timer;

        const loadPopup = async () => {
            try {
                // 1. Primary source: upcoming events with registration & showPopup enabled
                const evRes = await fetch("/api/events");
                if (evRes.ok) {
                    const events = await evRes.json();
                    const now = new Date();
                    const activeEvent = (Array.isArray(events) ? events : []).find((e) => {
                        if (e.status !== "upcoming") return false;
                        if (!e.registration?.enabled || !e.registration?.showPopup) return false;
                        if (e.registration.deadline && new Date(e.registration.deadline) < now) return false;
                        return true;
                    });

                    if (activeEvent && !cancelled) {
                        const isExternal =
                            activeEvent.registration.mode === "external" &&
                            !!activeEvent.registration.externalLink;
                        setPopup({
                            title: activeEvent.title,
                            description: activeEvent.description,
                            href: isExternal
                                ? activeEvent.registration.externalLink
                                : `/register?event=${activeEvent._id}`,
                            isExternal,
                            deadline: activeEvent.registration.deadline || null,
                            dateLabel: activeEvent.date || null,
                        });
                        timer = setTimeout(() => setIsVisible(true), 1500);
                        return;
                    }
                }

                // 2. Fallback: legacy active announcements (if any still exist in DB)
                const annRes = await fetch("/api/announcements?active=true");
                if (annRes.ok) {
                    const data = await annRes.json();
                    if (Array.isArray(data) && data.length > 0 && !cancelled) {
                        const ann = data[0];
                        const isExternal = !!ann.googleFormLink;
                        setPopup({
                            title: ann.title,
                            description: ann.description,
                            href: isExternal
                                ? ann.googleFormLink
                                : `/register${ann.linkedEvent ? `?event=${ann.linkedEvent}` : ""}`,
                            isExternal,
                            deadline: ann.expiryDate || null,
                            dateLabel: null,
                        });
                        timer = setTimeout(() => setIsVisible(true), 1500);
                    }
                }
            } catch { /* ignore */ }
        };

        loadPopup();
        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
        };
    }, []);

    if (!popup || !isVisible) return null;

    return (
        <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 z-[999] p-0 pointer-events-none animate-in slide-in-from-bottom-10 sm:slide-in-from-right-10 fade-in duration-500">
            <div className="bg-[#111827] border border-white/10 rounded-3xl w-full sm:max-w-[320px] mx-auto sm:mx-0 overflow-hidden shadow-2xl shadow-blue-500/20 pointer-events-auto transform hover:scale-[1.02] transition-transform duration-300 relative">
                {/* Close Button */}
                <button
                    onClick={() => setIsVisible(false)}
                    aria-label="Close Announcement"
                    className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 p-2.5 sm:p-2 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-md transition-all border border-white/10 shadow-lg"
                >
                    <svg className="w-4 h-4 sm:w-3 sm:h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {/* Header Decoration */}
                <div className="h-14 sm:h-16 bg-gradient-to-br from-blue-600 to-indigo-700 relative flex items-center px-6 overflow-hidden">
                    <div className="relative bg-white/10 p-2 rounded-xl backdrop-blur-md border border-white/20">
                        <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                </div>

                {/* Content */}
                <div className="p-5 sm:p-6 text-left relative">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest mb-3">
                        <Calendar className="w-3 h-3" />
                        Registration Open
                    </div>

                    <h2 className="text-base sm:text-lg font-black text-white mb-2 line-clamp-2">
                        {popup.title}
                    </h2>

                    {popup.description && (
                        <p className="text-gray-300 text-[11px] sm:text-xs leading-relaxed mb-4 sm:mb-5 line-clamp-2 sm:line-clamp-3">
                            {popup.description}
                        </p>
                    )}

                    <div className="space-y-3">
                        <a
                            href={popup.href}
                            target={popup.isExternal ? "_blank" : undefined}
                            rel={popup.isExternal ? "noopener noreferrer" : undefined}
                            className="flex items-center justify-center gap-2 w-full py-2.5 sm:py-3 bg-white text-black font-black text-sm rounded-xl hover:bg-blue-50 transition-all shadow-xl shadow-white/5 group"
                        >
                            Register Now
                            {popup.isExternal ? (
                                <ExternalLink className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                            ) : (
                                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                            )}
                        </a>
                    </div>
                </div>

                {/* Footer Info */}
                <div className="px-6 py-3 bg-white/[0.02] border-t border-white/5 flex items-center justify-between">
                    <p className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">
                        {popup.deadline
                            ? `Closes: ${new Date(popup.deadline).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: true,
                            })}`
                            : popup.dateLabel
                            ? `Date: ${new Date(popup.dateLabel).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                            })}`
                            : "Limited Seats · Register Soon"}
                    </p>
                </div>
            </div>
        </div>
    );
}
