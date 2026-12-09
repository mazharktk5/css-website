"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Users, LayoutGrid, List, Zap, Clock, MapPin } from "lucide-react";
import { groupBySession, getAcademicSession } from "@/lib/chapters";

const Events = () => {
    const [allEvents, setAllEvents] = useState([]);
    const [upcomingEvents, setUpcomingEvents] = useState([]);
    const [viewMode, setViewMode] = useState("grid"); // grid | list
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchEvents = async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/events`);
                const data = await res.json();
                const list = Array.isArray(data) ? data : [];
                // Upcoming events marked explicitly as "upcoming"
                setUpcomingEvents(
                    list
                        .filter((e) => e.status === "upcoming")
                        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                );
                // Archive only: hide upcoming, today's, and future events (dates are YYYY-MM-DD)
                const today = new Date().toISOString().slice(0, 10);
                setAllEvents(list.filter((e) => e.status !== "upcoming" && (!e.date || e.date < today)));
            } catch (err) {
                console.error("Failed to fetch events:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    const currentSession = useMemo(() => getAcademicSession(new Date()), []);

    const categories = useMemo(
        () => ["All", ...new Set([...upcomingEvents, ...allEvents].map((e) => e.category).filter((c) => c && c !== "past"))],
        [upcomingEvents, allEvents]
    );

    const filteredUpcoming = useMemo(
        () => upcomingEvents.filter((event) => selectedCategory === "All" || event.category === selectedCategory),
        [upcomingEvents, selectedCategory]
    );

    const filteredEvents = useMemo(
        () => allEvents.filter((event) => selectedCategory === "All" || event.category === selectedCategory),
        [allEvents, selectedCategory]
    );

    const displayedEvents = filteredEvents;

    const eventsByChapter = useMemo(
        () =>
            groupBySession(displayedEvents, (event) => event.date).map((group) => ({
                ...group,
                items: [...group.items].sort((a, b) => new Date(b.date) - new Date(a.date)),
            })),
        [displayedEvents]
    );

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-12 h-12 border-2 border-slate-100 border-t-[#1e3a8a] rounded-full"
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-[#1e3a8a]/10 selection:text-[#1e3a8a] pb-40">

            {/* Hero Section */}
            <header className="relative pt-32 pb-16 bg-[#1e3a8a]/10">
                <div className="max-w-5xl mx-auto px-6 text-center">
                    <motion.span
                        initial={{ opacity: 0, y: -10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-sm text-[#1e3a8a] font-medium tracking-wide"
                    >
                        Computing Students Society
                    </motion.span>

                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="mt-4 text-4xl md:text-5xl lg:text-6xl font-semibold text-slate-900 leading-tight"
                    >
                        Explore, Learn & Build
                        <span className="block text-[#1e3a8a]">Events & Workshops</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.2 }}
                        className="mt-6 text-lg md:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed"
                    >
                        A student-led community hosting workshops, hackathons, and collaborative projects. Browse past and upcoming events.
                    </motion.p>

                    {/* Stats Cards */}
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3 }}
                        className="mt-10 flex justify-center gap-8 flex-wrap"
                    >
                        <div className="px-6 py-4 text-center bg-white/20 rounded-2xl border border-white/10 backdrop-blur-xl">
                            <p className="text-3xl font-black text-[#1e3a8a]">{filteredEvents.length + filteredUpcoming.length}</p>
                            <span className="text-xs font-bold uppercase tracking-widest text-slate-700">Filtered</span>
                        </div>
                        <div className="px-6 py-4 text-center bg-white/20 rounded-2xl border border-white/10 backdrop-blur-xl">
                            <p className="text-3xl font-black text-[#1e3a8a]">{allEvents.length + upcomingEvents.length}</p>
                            <span className="text-xs font-bold uppercase tracking-widest text-slate-700">Total</span>
                        </div>
                    </motion.div>
                </div>
            </header>

            {/* Filters */}
            <div className="sticky top-20 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 py-6">
                <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center gap-4">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wide transition-all
                ${selectedCategory === cat ? 'bg-[#1e3a8a] text-white shadow-lg' : 'text-slate-500 hover:text-[#1e3a8a] hover:bg-blue-50'}`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Events Content */}
            <main className="max-w-7xl mx-auto px-6 mt-14">
                {filteredUpcoming.length > 0 && (
                    <section className="mb-24 pb-20 border-b border-slate-200/80">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                            <div>
                                <div className="flex items-center gap-3 mb-3 text-[#1e3a8a]">
                                    <span className="w-6 h-px bg-[#1e3a8a]" />
                                    <span className="text-[11px] font-bold uppercase tracking-[0.25em]">
                                        {currentSession ? `Session ${currentSession.label}` : "Next Up"}
                                    </span>
                                </div>
                                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
                                    Upcoming <span className="text-[#1e3a8a]">Events</span>
                                </h2>
                                <div className="w-20 h-1.5 bg-[#1e3a8a] rounded-full" />
                            </div>
                            <p className="text-slate-500 font-medium tracking-wide italic">
                                {filteredUpcoming.length} upcoming event{filteredUpcoming.length !== 1 ? "s" : ""} &middot; Dates to be announced
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                            {filteredUpcoming.map((event, idx) => (
                                <Link key={event._id || idx} href={`/events/${event._id}`} className="block h-full">
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.3, delay: idx * 0.05 }}
                                        className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg hover:border-[#1e3a8a]/30 transition-all duration-300 flex flex-col h-full"
                                    >
                                        <div className="relative h-48 w-full">
                                            <Image
                                                src={event.image || "/images/gallery/placeholder.jpg"}
                                                alt={event.title}
                                                fill
                                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                                className="object-cover transition-transform duration-500 group-hover:scale-105 rounded-t-2xl"
                                            />
                                            <span className="absolute top-3 left-3 px-3 py-1 bg-white/95 rounded-full text-[10px] font-bold uppercase text-[#1e3a8a] border border-slate-200">
                                                {event.category}
                                            </span>
                                            <span className="absolute top-3 right-3 px-3 py-1 bg-[#1e3a8a] text-white rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm">
                                                {event.registration?.enabled && (!event.registration.deadline || new Date(event.registration.deadline) >= new Date())
                                                    ? "Registration Open"
                                                    : event.date
                                                    ? "Upcoming"
                                                    : "Coming Soon"}
                                            </span>
                                        </div>
                                        <div className="p-4 flex flex-col h-[216px]">
                                            <div className="flex items-center gap-2 mb-2 text-[#1e3a8a] text-[10px] font-bold uppercase">
                                                {event.date ? (
                                                    <>
                                                        <Calendar className="w-3.5 h-3.5" /> {formatDate(event.date)}
                                                    </>
                                                ) : (
                                                    <>
                                                        <Clock className="w-3.5 h-3.5" /> Coming Soon
                                                    </>
                                                )}
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2 h-[56px]">{event.title}</h3>
                                            <p className="text-slate-500 text-[11px] font-medium line-clamp-3 h-[50px]">{event.description}</p>
                                            <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100">
                                                <div className="flex items-center gap-2 text-[10px] font-bold uppercase text-slate-500">
                                                    <MapPin className="w-3.5 h-3.5 text-[#1e3a8a]" /> {event.location || "Venue TBA"}
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                <AnimatePresence mode="popLayout">
                    {eventsByChapter.length > 0 ? (
                        <div>
                            {eventsByChapter.map(({ label, long, items }) => {
                                const isOngoing = currentSession && label === currentSession.label;
                                return (
                                <section key={label} className="mb-32 last:mb-0">
                                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
                                        <div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                                                    {isOngoing ? "Ongoing Session · Completed" : "Archive"}
                                                </span>
                                            </div>
                                            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
                                                Chapter <span className="text-[#1e3a8a]">{label}</span>
                                            </h2>
                                            <div className="w-20 h-1.5 bg-[#1e3a8a] rounded-full" />
                                        </div>
                                        <p className="text-slate-500 font-medium tracking-wide italic">
                                            {items.length} completed event{items.length !== 1 ? "s" : ""} &middot; {long}
                                        </p>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                        {items.map((event, idx) => (
                                            <Link key={event._id || idx} href={`/events/${event._id}`} className="block h-full">
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    transition={{ duration: 0.3, delay: idx * 0.05 }}
                                                    className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col h-full"
                                                >
                                                    <div className="relative h-48 w-full">
                                                        <Image
                                                            src={event.image || "/images/gallery/placeholder.jpg"}
                                                            alt={event.title}
                                                            fill
                                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                                            className="object-cover transition-transform duration-500 group-hover:scale-105 rounded-t-2xl"
                                                        />
                                                        <span className="absolute top-3 left-3 px-3 py-1 bg-white/90 rounded-full text-[10px] font-bold uppercase text-[#1e3a8a] border border-slate-200">
                                                            {event.category}
                                                        </span>
                                                    </div>
                                                    <div className="p-4 flex flex-col h-[216px]">
                                                        <div className="flex items-center gap-2 mb-2 text-[#1e3a8a] text-[10px] font-bold uppercase">
                                                            <Calendar className="w-3.5 h-3.5" /> {formatDate(event.date)}
                                                        </div>
                                                        <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2 h-[56px]">{event.title}</h3>
                                                        <p className="text-slate-500 text-[11px] font-medium line-clamp-3 h-[50px]">{event.description}</p>
                                                        <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100">
                                                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase text-slate-400">
                                                                <Users className="w-4 h-4 text-[#1e3a8a]" /> {event.participants || "ARCHIVED"}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            </Link>
                                        ))}
                                    </div>
                                </section>
                                );
                            })}
                        </div>
                    ) : filteredUpcoming.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-40 text-center">
                            <div className="p-12 bg-slate-50 rounded-full border border-slate-200 mb-10">
                                <Zap className="w-16 h-16 text-slate-300" />
                            </div>
                            <h3 className="text-3xl font-bold text-slate-900">No Events Found</h3>
                            <p className="text-slate-500 max-w-md mt-4 font-medium leading-relaxed">
                                No events match your selected category.
                            </p>
                            <button
                                onClick={() => setSelectedCategory("All")}
                                className="mt-8 px-6 py-3 bg-[#1e3a8a] text-white text-[10px] font-bold uppercase tracking-widest rounded-xl hover:scale-105 transition-all shadow-md"
                            >
                                Clear Filters
                            </button>
                        </div>
                    ) : null}
                </AnimatePresence>
            </main>
        </div>
    );
};

export default Events;