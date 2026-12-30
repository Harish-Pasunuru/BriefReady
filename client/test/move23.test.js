import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCopiedBrief,
  updateChecklistItem,
} from "../src/textUtils.js";

const baseBrief = {
  projectOverview: "Overview",
  features: [],
  constraints: [],
  responsibilities: [],
  deadlines: [],
  unresolvedFields: [],
};

const statusCases = [
  [false, "[ ]"],
  [true, "[x]"],
];

statusCases.forEach(([checked, marker], index) => {
  test(`Move 2.3 copied checklist status ${index + 1}`, () => {
    const copied = buildCopiedBrief(baseBrief, [
      { text: "Task", confirmed: checked },
    ]);
    assert.ok(copied.includes(`- ${marker} Task`));
  });
});

for (let index = 0; index < 5; index += 1) {
  test(`Move 2.3 checklist edit preserves status ${index + 1}`, () => {
    const items = [{ id: "chk-1", text: "Old", confirmed: index % 2 === 0 }];
    const updated = updateChecklistItem(items, "chk-1", {
      text: `Edited ${index}`,
    });
    assert.equal(updated[0].confirmed, items[0].confirmed);
    assert.equal(updated[0].text, `Edited ${index}`);
  });
}

const emptyCases = [
  ["features", "No features identified."],
  ["constraints", "No constraints identified."],
  ["responsibilities", "No responsibilities identified."],
  ["deadlines", "No deadlines identified."],
];

emptyCases.forEach(([section, note], index) => {
  test(`Move 2.3 empty section note ${index + 1}`, () => {
    const brief = { ...baseBrief, [section]: [] };
    assert.match(buildCopiedBrief(brief), new RegExp(note));
  });
});

for (let index = 0; index < 2; index += 1) {
  test(`Move 2.3 unresolved label ${index + 1}`, () => {
    const copied = buildCopiedBrief({
      ...baseBrief,
      unresolvedFields: [
        { field: `Field ${index}`, status: "To be confirmed" },
      ],
    });
    assert.match(copied, new RegExp(`Field: Field ${index}`));
    assert.match(copied, /Status: To be confirmed/);
  });
}

test("Move 2.3 no unresolved fields note", () => {
  assert.match(buildCopiedBrief(baseBrief), /No unresolved fields\./);
});

test("Move 2.3 no deliverables note", () => {
  assert.match(buildCopiedBrief(baseBrief), /No deliverables identified\./);
});
