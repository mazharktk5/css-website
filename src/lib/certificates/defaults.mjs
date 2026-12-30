// The design a newly issued session certificate is frozen with. Certificates
// that already exist are never touched, so they keep the original design.
export function designForNew(record, template) {
    if ((record.type || "session") !== "session" || !template) return {};
    const { key, name, backgroundUrl, layout } = template;
    return { templateKey: key, templateSnapshot: { key, name, backgroundUrl, layout } };
}

// The design a session upload asked for, else the one marked as default.
export function pickTemplate(record, templates) {
    const key = String(record.templateKey || "").trim().toLowerCase();
    if (!key) return templates.find((t) => t.isDefault) || null;
    const chosen = templates.find((t) => t.key === key);
    if (!chosen) throw new Error(`Unknown certificate design: ${key}`);
    return chosen;
}
