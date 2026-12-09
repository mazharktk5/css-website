import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Event from "@/models/Event";
import { verifyAuth, unauthorized } from "@/lib/auth";

// GET events (public) — Upcoming pinned first (soonest date, then newest),
// followed by Past events sorted newest date -> oldest.
export async function GET() {
    try {
        await dbConnect();
        const events = await Event.find({}).lean();
        events.sort((a, b) => {
            const aUp = a.status === "upcoming";
            const bUp = b.status === "upcoming";
            if (aUp !== bUp) return aUp ? -1 : 1;
            if (aUp) {
                if (a.date && b.date) return a.date.localeCompare(b.date);
                if (a.date) return -1;
                if (b.date) return 1;
                return new Date(b.createdAt) - new Date(a.createdAt);
            }
            if (a.date && b.date && a.date !== b.date) return b.date.localeCompare(a.date);
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
        return NextResponse.json(events);
    } catch (error) {
        return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 });
    }
}

// POST create event (auth required)
export async function POST(request) {
    const user = verifyAuth(request);
    if (!user) return unauthorized();

    try {
        await dbConnect();
        const body = await request.json();
        const event = await Event.create(body);
        return NextResponse.json(event, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
    }
}
