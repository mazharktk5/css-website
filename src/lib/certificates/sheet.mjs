const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizeEmail = (value) => String(value ?? "").trim().toLowerCase();

// Rows come from XLSX sheet_to_json; row 1 of the sheet is the header.
export function parseRows(rows) {
    const headers = Object.keys(rows[0] || {});
    const find = (exact, part) =>
        headers.find((h) => exact.includes(h.trim().toLowerCase())) || headers.find((h) => h.toLowerCase().includes(part));
    const emailKey = find(["email", "email address"], "email");
    const nameKey = find(["name", "full name"], "name");
    if (!emailKey || !nameKey) throw new Error("The sheet needs a Name column and an Email column.");

    const recipients = [];
    const errors = [];
    const seen = new Set();

    rows.forEach((raw, i) => {
        const row = i + 2;
        const name = String(raw[nameKey] ?? "").trim();
        const email = normalizeEmail(raw[emailKey]);

        if (!name && !email) return;
        if (!name) errors.push({ row, message: "Name is missing" });
        else if (!EMAIL_RE.test(email)) errors.push({ row, message: "Email is missing or invalid" });
        else if (seen.has(email)) errors.push({ row, message: `Email repeated: ${email}` });
        else {
            seen.add(email);
            recipients.push({ name, email });
        }
    });

    return { recipients, errors };
}
