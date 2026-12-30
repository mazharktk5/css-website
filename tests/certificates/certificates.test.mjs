import test from "node:test";
import assert from "node:assert/strict";
import { generateCode, CODE_RE } from "../../src/lib/certificates/code.mjs";
import { parseRows } from "../../src/lib/certificates/sheet.mjs";
import { publicRecord } from "../../src/lib/certificates/view.mjs";

test("codes match the format", () => {
    assert.match(generateCode(2027), CODE_RE);
    assert.match(generateCode(2027), /^CSS-2027-[A-HJ-NP-Z2-9]{8}$/);
});
test("reads common headers, commas in names, and reports bad rows", () => {
    const r = parseRows([
        { "Student Full Name": "Ali, Khan", "Email Address": " A+x@UOP.edu.pk " },
        { "Student Full Name": "", "Email Address": "" },
        { "Student Full Name": "Again", "Email Address": "a+x@uop.edu.pk" },
        { "Student Full Name": "Bad", "Email Address": "nope" },
    ]);
    assert.deepEqual(r.recipients, [{ name: "Ali, Khan", email: "a+x@uop.edu.pk" }]);
    assert.deepEqual(r.errors.map((e) => e.row), [4, 5]);
});
test("an exact Name column wins over another name column", () => {
    const r = parseRows([{ "Father Name": "F", Name: "N", Email: "n@a.co" }]);
    assert.equal(r.recipients[0].name, "N");
});
test("a sheet without the columns is refused", () => assert.throws(() => parseRows([{ Roll: "1" }]), /Name.*Email/));
test("the public record has no email", () => {
    const out = publicRecord({ fullName: "A", email: "a@b.co", code: "CSS-2027-ABCDEFGH", type: "session", _id: "1", __v: 0 });
    assert.ok(!JSON.stringify(out).includes("a@b.co"));
    assert.equal(out.fullName, "A");
});
