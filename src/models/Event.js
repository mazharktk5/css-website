import mongoose from "mongoose";

const EventSchema = new mongoose.Schema({
    title: { type: String, required: true },
    status: { type: String, enum: ["past", "upcoming"], default: "past" },
    date: { type: String, default: "" },
    time: { type: String, default: "" },
    location: { type: String, default: "" },
    image: { type: String, default: "" },
    description: { type: String, default: "" },
    tags: [{ type: String }],
    category: { type: String, required: true },
    participants: { type: String, default: "" },
}, { timestamps: true });

if (process.env.NODE_ENV === "development") {
    delete mongoose.models.Event;
}

export default mongoose.models.Event || mongoose.model("Event", EventSchema);
