import * as XLSX from "xlsx";
import { parseRows } from "./sheet.mjs";

// Reads an Excel or CSV file into { recipients, errors }.
export async function readRecipients(file) {
    const book = file.name.toLowerCase().endsWith(".csv")
        ? XLSX.read(await file.text(), { type: "string", raw: true })
        : XLSX.read(await file.arrayBuffer());
    const rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: "", raw: false, blankrows: true });
    const result = parseRows(rows);
    if (!result.recipients.length) throw new Error("No valid rows found in the file.");
    return result;
}

export const skippedNote = (errors) =>
    errors.length ? ` Skipped: ${errors.map((e) => `row ${e.row} (${e.message})`).join(", ")}.` : "";
