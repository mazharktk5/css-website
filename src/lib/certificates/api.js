// Admin requests from the browser. Throws with the server's messages.
export async function adminApi(path, { method = "GET", body } = {}) {
    const res = await fetch(path, {
        method,
        headers: {
            Authorization: `Bearer ${localStorage.getItem("admin_token")}`,
            ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.errors?.join(" · ") || data.error || "Request failed");
    return data;
}
