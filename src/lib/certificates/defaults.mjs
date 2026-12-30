// The design a newly issued session certificate is frozen with. Certificates
// that already exist are never touched, so they keep the original design.
export function designForNew(record, template) {
    if ((record.type || "session") !== "session" || !template) return {};
    const { key, name, backgroundUrl, layout } = template;
    return { templateKey: key, templateSnapshot: { key, name, backgroundUrl, layout } };
}
