import test from "node:test";
import assert from "node:assert/strict";
import { buildCopiedBrief, mapDraftToBrief } from "../src/textUtils.js";

test("draft mapper creates grouped editable state", () => {
  const brief = mapDraftToBrief({
    projectOverview: "Overview",
    features: ["Feature"],
    constraints: [],
    responsibilities: ["Responsibility"],
    deadlines: ["Deadline"],
    deliverables: [],
    unresolvedFields: [{ field: "Contact method", status: "To be confirmed" }],
  });
  assert.equal(brief.features[0], "Feature");
  assert.equal(brief.deadlines[0], "Deadline");
});

test("copied brief matches edited grouped state", () => {
  const brief = mapDraftToBrief({
    projectOverview: "Edited overview",
    features: ["Edited feature"],
    constraints: ["Edited constraint"],
    responsibilities: ["Edited responsibility"],
    deadlines: ["Edited deadline"],
    deliverables: [],
    unresolvedFields: [{ field: "Contact method", status: "To be confirmed" }],
  });
  const copied = buildCopiedBrief(brief, [
    { text: "Checked deliverable", confirmed: true },
    { text: "Unchecked deliverable", confirmed: false },
  ]);
  assert.match(copied, /Edited overview/);
  assert.match(copied, /Edited feature/);
  assert.match(copied, /Edited constraint/);
  assert.match(copied, /Edited responsibility/);
  assert.match(copied, /Edited deadline/);
  assert.match(copied, /Checked deliverable/);
  assert.match(copied, /\[ \] Unchecked deliverable/);
});

test("copied brief is plain text", () => {
  const brief = mapDraftToBrief({
    projectOverview: "A &amp; B",
    features: [],
    constraints: [],
    responsibilities: [],
    deadlines: [],
    deliverables: [],
    unresolvedFields: [],
  });
  assert.ok(buildCopiedBrief(brief).startsWith("PROJECT BRIEF\n\nProject overview\nA &amp; B"));
});
