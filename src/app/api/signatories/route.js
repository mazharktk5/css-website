import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Signatory from "@/models/Signatory";
import { verifyAuth, unauthorized } from "@/lib/auth";

// Admin: saved certificate signatories
export async function GET(request) {
    if (!verifyAuth(request)) return unauthorized();
    try {
        await dbConnect();
        return NextResponse.json(await Signatory.find({}).sort({ title: 1 }).lean());
    } catch {
        return NextResponse.json({ error: "Failed to fetch signatories" }, { status: 500 });
    }
}

export async function POST(request) {
    if (!verifyAuth(request)) return unauthorized();
    try {
        await dbConnect();
        const { name, title, signatureUrl } = await request.json();
        const signatory = await Signatory.create({ name, title, signatureUrl });
        return NextResponse.json(signatory, { status: 201 });
    } catch (error) {
        const invalid = error?.name === "ValidationError";
        return NextResponse.json({ error: invalid ? "Name, title and signature are required" : "Failed to save signatory" }, { status: invalid ? 400 : 500 });
    }
}
