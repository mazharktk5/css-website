import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Signatory from "@/models/Signatory";
import { verifyAuth, unauthorized } from "@/lib/auth";

export async function PUT(request, { params }) {
    if (!verifyAuth(request)) return unauthorized();
    try {
        await dbConnect();
        const { id } = await params;
        const { name, title, signatureUrl } = await request.json();
        const signatory = await Signatory.findByIdAndUpdate(id, { $set: { name, title, signatureUrl } }, { new: true, runValidators: true });
        if (!signatory) return NextResponse.json({ error: "Signatory not found" }, { status: 404 });
        return NextResponse.json(signatory);
    } catch {
        return NextResponse.json({ error: "Failed to update signatory" }, { status: 500 });
    }
}

// Issued certificates keep their own copy of the signature, so deleting is safe.
export async function DELETE(request, { params }) {
    if (!verifyAuth(request)) return unauthorized();
    try {
        await dbConnect();
        const { id } = await params;
        const signatory = await Signatory.findByIdAndDelete(id);
        if (!signatory) return NextResponse.json({ error: "Signatory not found" }, { status: 404 });
        return NextResponse.json({ message: "Signatory deleted" });
    } catch {
        return NextResponse.json({ error: "Failed to delete signatory" }, { status: 500 });
    }
}
