// What the public may see of a certificate record. Never the email address.
export function publicRecord(record) {
    const { email, _id, __v, createdAt, updatedAt, ...rest } = record;
    return rest;
}
