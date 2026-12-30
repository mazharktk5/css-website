import test from "node:test";
import assert from "node:assert/strict";
import { fillPlaceholders, toRuns, needsSpeaker } from "../../src/lib/certificates/text.mjs";

test("fills placeholders in any case and keeps unknown ones visible", () => {
    const out = fillPlaceholders("{Name} at {event name} by {Speaker Name} {Other}", { name: "Ali", event: "Git 101", speaker: "Sara" });
    assert.equal(out, "Ali at Git 101 by Sara {Other}");
});
test("a missing value leaves its placeholder", () => assert.equal(fillPlaceholders("{Speaker Name}", {}), "{Speaker Name}"));
test("knows when a speaker is needed", () => {
    assert.ok(needsSpeaker("by {speaker name}"));
    assert.ok(!needsSpeaker("by CSS"));
});
test("**bold** and quoted words are bold, the stars are not printed", () => {
    assert.deepEqual(toRuns('by **Computing Society** on "Git Day" now'), [
        { word: "by", bold: false }, { word: "Computing", bold: true }, { word: "Society", bold: true },
        { word: "on", bold: false }, { word: '"Git', bold: true }, { word: 'Day"', bold: true }, { word: "now", bold: false },
    ]);
});
test("punctuation after a closing marker stays with its word", () => {
    assert.deepEqual(toRuns("**Society**, then"), [{ word: "Society,", bold: true }, { word: "then", bold: false }]);
});
