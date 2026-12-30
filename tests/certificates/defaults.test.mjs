import test from "node:test";
import assert from "node:assert/strict";
import { designForNew, pickTemplate } from "../../src/lib/certificates/defaults.mjs";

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

test("a session can ask for its own design, else the default is used", () => {
    const other = { key: "other", name: "Other", backgroundUrl: "/o.png", layout: {} };
    const all = [template, other];
    assert.equal(pickTemplate({ templateKey: "Other " }, all), other);
    assert.equal(pickTemplate({}, all), template);
    assert.equal(pickTemplate({}, [other]), null);
    assert.throws(() => pickTemplate({ templateKey: "gone" }, all), /gone/);
});
