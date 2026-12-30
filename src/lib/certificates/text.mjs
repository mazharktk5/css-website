// Placeholders a template description may use: {Name}, {Event Name}, {Speaker Name}.
const KEYS = { name: "name", "event name": "event", "speaker name": "speaker" };

export const fillPlaceholders = (text, values) =>
    String(text || "").replace(/\{([^{}]+)\}/g, (whole, label) => values[KEYS[label.trim().toLowerCase()]] || whole);

export const needsSpeaker = (text) => /\{\s*speaker name\s*\}/i.test(String(text || ""));

// Splits text into words. Words inside "quotes" or **stars** are bold.
export function toRuns(text) {
    let quoted = false;
    let starred = false;
    return String(text || "").split(" ").map((raw) => {
        const stars = raw.split("**").length - 1;
        const quotes = raw.split('"').length - 1;
        const bold = quoted || starred || stars > 0 || quotes > 0;
        if (stars % 2) starred = !starred;
        if (quotes % 2) quoted = !quoted;
        return { word: raw.replaceAll("**", ""), bold };
    });
}
