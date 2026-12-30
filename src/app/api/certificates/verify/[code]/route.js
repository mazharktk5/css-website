import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import CertificateRecord from "@/models/CertificateRecord";
import { CODE_RE } from "@/lib/certificates/code.mjs";
import { publicRecord } from "@/lib/certificates/view.mjs";

// GET — public: the certificate behind a QR code.
export async function GET(request, { params }) {
    const code = String((await params).code || "").trim().toUpperCase();
    const notFound = () => NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    if (!CODE_RE.test(code)) return notFound();
    try {
        await dbConnect();
        const record = await CertificateRecord.findOne({ code }).lean();
        return record ? NextResponse.json(publicRecord(record)) : notFound();
    } catch (error) {
        console.error("certificate verify:", error);
        return NextResponse.json({ error: "Verification failed, please try again." }, { status: 500 });
    }
}
