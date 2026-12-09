"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X, ArrowRight, Instagram, Linkedin, Mail, Calendar } from "lucide-react";
import logo from "../../public/images/logo/cssfinallogo.jpeg";

export default function Navbar() {
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [nextUpcoming, setNextUpcoming] = useState(null);
    const [bannerDismissed, setBannerDismissed] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener("scroll", handleScroll, { passive: true });
        // Prevent scrolling when mobile menu is open
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => window.removeEventListener("scroll", handleScroll);
    }, [open]);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/events")
            .then((r) => (r.ok ? r.json() : []))
            .then((data) => {
                if (cancelled || !Array.isArray(data)) return;
                const upcoming = data.filter((e) => e.status === "upcoming");
                if (upcoming.length === 0) return;
                // Prefer the earliest confirmed date; otherwise newest created
                upcoming.sort((a, b) => {
                    if (a.date && b.date) return a.date.localeCompare(b.date);
                    if (a.date) return -1;
                    if (b.date) return 1;
                    return new Date(b.createdAt) - new Date(a.createdAt);
                });
                setNextUpcoming(upcoming[0]);
            })
            .catch(() => { /* ignore */ });
        return () => { cancelled = true; };
    }, []);

    const formatUpcomingDate = (dateString) => {
        if (!dateString) return null;
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) return null;
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    };

    const navLinks = [
        { name: "About", href: "/about" },
        { name: "Events", href: "/events" },
        { name: "Gallery", href: "/gallery" },
        { name: "Alumni", href: "/alumni" },
        { name: "Certificates", href: "/certificates" },
    ];

    return (
        <>
            <header className="fixed top-0 left-0 w-full z-[100]">
                <nav
                    className={`w-full transition-all duration-500 ${scrolled
                        ? "bg-[#1e3a8a]/90 backdrop-blur-md py-3 shadow-xl"
                        : "bg-[#1e3a8a] py-5"
                        }`}
                >
                    <div className="max-w-7xl mx-auto px-6 flex items-center justify-between gap-6">

                        {/* LOGO SECTION */}
                        <Link href="/" className="flex items-center gap-2 group shrink-0">
                            <div className="relative w-11 h-11 transition-transform duration-300 group-hover:scale-105">
                                <Image
                                    src={logo}
                                    alt="CSS Logo"
                                    fill
                                    sizes="44px"
                                    loading="eager"
                                    priority
                                    className="rounded-full object-cover border-2 border-white/20 shadow-inner"
                                />
                            </div>
                            <div className="flex flex-col justify-center">
                                <h1 className="font-black text-sm sm:text-lg text-white tracking-tight leading-tight uppercase">
                                    Computing Students <span className="text-blue-300 block sm:inline">Society</span>
                                </h1>
                            </div>
                        </Link>

                        {/* Desktop Links — Centered between Logo and Contact */}
                        <div className="hidden lg:flex items-center justify-center space-x-8">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.name}
                                    href={link.href}
                                    className="group relative text-[13px] font-extrabold uppercase tracking-widest text-white hover:text-blue-200 transition-colors whitespace-nowrap"
                                >
                                    {link.name}
                                    <span className="absolute -bottom-2 left-0 w-0 h-[3px] bg-blue-300 transition-all duration-300 group-hover:w-full rounded-full" />
                                </Link>
                            ))}
                        </div>

                        {/* Right CTA */}
                        <Link
                            href="/contact"
                            className="hidden lg:flex shrink-0 items-center gap-2 px-7 py-2.5 bg-white text-[#1e3a8a] rounded-full font-black text-[13px] tracking-widest uppercase transition-all duration-300 hover:scale-105 shadow-lg active:scale-95 group"
                        >
                            Contact
                            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                        </Link>

                        {/* MOBILE MENU TOGGLE - Cleaner Style */}
                        <button
                            onClick={() => setOpen(!open)}
                            aria-label="Toggle Navigation Menu"
                            className="lg:hidden relative z-[150] p-2 text-white bg-white/10 hover:bg-white/20 rounded-full transition-all active:scale-90"
                        >
                            {open ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </nav>

                {/* Thin Upcoming Event Bar */}
                {nextUpcoming && !bannerDismissed && (() => {
                    const reg = nextUpcoming.registration;
                    const regOpen =
                        reg?.enabled &&
                        (!reg.deadline || new Date(reg.deadline) >= new Date());
                    const isExternal = reg?.mode === "external" && !!reg.externalLink;
                    const registerHref = isExternal
                        ? reg.externalLink
                        : `/register?event=${nextUpcoming._id}`;

                    return (
                        <div className="w-full bg-[#0f172a]/95 backdrop-blur-md text-white border-b border-white/10">
                            <div className="max-w-7xl mx-auto px-6 py-1.5 flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2.5 min-w-0 flex-1 justify-center">
                                    <Link
                                        href={`/events/${nextUpcoming._id}`}
                                        className="flex items-center gap-2.5 min-w-0 hover:text-blue-200 transition-colors"
                                    >
                                        <span className="shrink-0 px-2 py-0.5 rounded bg-[#1e3a8a] text-blue-200 text-[10px] font-bold uppercase tracking-wider">
                                            Upcoming
                                        </span>
                                        <span className="font-semibold truncate">{nextUpcoming.title}</span>
                                        <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-300 shrink-0">
                                            <span className="text-slate-500">&middot;</span>
                                            <Calendar className="w-3 h-3 text-blue-300" />
                                            {formatUpcomingDate(nextUpcoming.date)
                                                ? `${formatUpcomingDate(nextUpcoming.date)}${nextUpcoming.time ? ` (${nextUpcoming.time})` : ""}`
                                                : "Coming Soon"}
                                            {nextUpcoming.location ? ` · ${nextUpcoming.location}` : ""}
                                        </span>
                                    </Link>
                                    {regOpen && (
                                        <a
                                            href={registerHref}
                                            target={isExternal ? "_blank" : undefined}
                                            rel={isExternal ? "noopener noreferrer" : undefined}
                                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#1e3a8a] font-bold text-[10px] uppercase tracking-wider hover:bg-blue-100 transition-colors"
                                        >
                                            Register
                                            <ArrowRight className="w-3 h-3" />
                                        </a>
                                    )}
                                </div>
                                <button
                                    onClick={() => setBannerDismissed(true)}
                                    aria-label="Dismiss upcoming event bar"
                                    className="shrink-0 p-1 text-slate-400 hover:text-white transition-colors"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    );
                })()}
            </header>



            {/* MOBILE NAV — CSS transitions instead of framer-motion */}
            {/* Soft Backdrop */}
            <div
                onClick={() => setOpen(false)}
                className={`fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[98] lg:hidden transition-opacity duration-300 ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    }`}
            />

            {/* Side Drawer */}
            <div
                className={`fixed right-0 top-0 h-full w-[80%] max-w-[320px] bg-[#1e3a8a] z-[99] lg:hidden flex flex-col shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : "translate-x-full"
                    }`}
            >
                <div className="flex flex-col h-full pt-32 px-6 pb-12">

                    {/* Nav Links - Centered and Spaced */}
                    <div className="flex flex-col items-center space-y-8">
                        {navLinks.map((link) => (
                            <Link
                                key={link.name}
                                href={link.href}
                                className="text-2xl font-extrabold text-white uppercase tracking-[0.15em] hover:text-blue-300 transition-all active:scale-95"
                                onClick={() => setOpen(false)}
                            >
                                {link.name}
                            </Link>
                        ))}
                    </div>

                    {/* Bottom Section */}
                    <div className="mt-auto">
                        <Link
                            href="/contact"
                            className="flex items-center justify-center gap-2 w-full py-4 bg-white text-[#1e3a8a] rounded-full font-black uppercase tracking-widest text-xs shadow-xl transition-transform active:scale-95"
                            onClick={() => setOpen(false)}
                        >
                            Contact Us <ArrowRight size={16} />
                        </Link>

                        {/* Simple Social Row */}
                        <div className="flex justify-center gap-8 mt-10 text-white/70">
                            <a href="https://www.instagram.com/css.dcs.uop" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                                <Instagram size={20} />
                            </a>
                            <a href="https://www.linkedin.com/company/computing-students-society/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                                <Linkedin size={20} />
                            </a>
                            <a href="mailto:computing.society@uop.edu.pk" aria-label="Email">
                                <Mail size={20} />
                            </a>
                        </div>

                        <p className="text-center text-[8px] text-white/50 mt-6 tracking-[0.3em] uppercase font-bold">
                            Computing Students Society
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}