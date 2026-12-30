import mongoose from "mongoose";

const SignatorySchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    signatureUrl: { type: String, required: true },
}, { timestamps: true });

export default mongoose.models.Signatory || mongoose.model("Signatory", SignatorySchema);
