import test from "node:test";
import assert from "node:assert/strict";
import { designForNew } from "../../src/lib/certificates/defaults.mjs";

const template = { key: "new-design", name: "New", backgroundUrl: "/bg.png", layout: { name: {} }, isDefault: true, _id: "1" };

test("a new session certificate gets a frozen copy of the default design", () => {
    assert.deepEqual(designForNew({}, template), {
        templateKey: "new-design",
        templateSnapshot: { key: "new-design", name: "New", backgroundUrl: "/bg.png", layout: { name: {} } },
    });
});
test("no default design keeps the original certificate", () => assert.deepEqual(designForNew({ type: "session" }, null), {}));
test("kahoot and special-template certificates keep their own design", () => {
    assert.deepEqual(designForNew({ type: "kahoot" }, template), {});
    assert.deepEqual(designForNew({ type: "custom" }, template), {});
});
