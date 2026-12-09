"use client";
import FadeIn from "@/components/FadeIn";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Users, Clock } from "lucide-react";

export function EventCard({ event, index }) {
  const isUpcoming = event.status === "upcoming";
  const formatDate = (dateString) => {
    if (!dateString) return "Coming Soon";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <FadeIn delay={index * 100} className="h-full">
      <Link href={`/events/${event._id}`} className="block h-full">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-lg transition flex flex-col h-full">
          <div className="relative h-48">
            <Image
              src={event.image || "/images/gallery/placeholder.jpg"}
              alt={event.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
            {isUpcoming && (
              <span className="absolute top-3 right-3 px-3 py-1 bg-[#1e3a8a] text-white rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm">
                {event.registration?.enabled && (!event.registration.deadline || new Date(event.registration.deadline) >= new Date())
                  ? "Registration Open"
                  : event.date
                  ? "Upcoming"
                  : "Coming Soon"}
              </span>
            )}
          </div>

          <div className="p-6 flex flex-col h-[276px]">
            <div className="flex items-center justify-between mb-4 text-sm text-slate-500">
              <div className={`flex items-center gap-2 ${isUpcoming ? "text-[#1e3a8a] font-semibold" : ""}`}>
                {isUpcoming ? (
                  event.date ? (
                    <>
                      <Calendar className="w-4 h-4 text-[#1e3a8a]" />
                      {formatDate(event.date)}
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4 text-[#1e3a8a]" />
                      Coming Soon
                    </>
                  )
                ) : (
                  <>
                    <Calendar className="w-4 h-4 text-[#1e3a8a]" />
                    {formatDate(event.date)}
                  </>
                )}
              </div>
              <span className="text-xs font-medium text-[#1e3a8a]">
                {event.category}
              </span>
            </div>

            <h3 className="text-xl font-semibold text-slate-900 mb-3 line-clamp-2 h-[56px]">
              {event.title}
            </h3>

            <p className="text-slate-600 text-sm leading-relaxed line-clamp-3 mb-6 h-[68px]">
              {event.description}
            </p>

            <div className="flex items-center justify-between text-sm mt-auto pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-slate-500">
                <Users className="w-4 h-4" />
                {isUpcoming ? (event.location || (event.time ? event.time : "Date & Time TBA")) : (event.participants || "Participants")}
              </div>
            </div>
          </div>
        </div>
      </Link>
    </FadeIn>
  );
}
