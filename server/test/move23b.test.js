import test from "node:test";
import assert from "node:assert/strict";
import { analyzeRequest } from "../src/analysis/engine.js";

test("Move 2.3 yearless month deadline remains unclear", () => {
  const result = analyzeRequest("The dead line is jan 2.");
  const deadline = result.unclearRequirements.find((item) =>
    item.reason.includes("year is missing"),
  );

  assert.equal(deadline.evidence, "jan 2");
  assert.match(deadline.suggestion, /year/i);
  assert.equal(
    result.confirmedRequirements.some(
      (item) => item.category === "deadline",
    ),
    false,
  );
});

test("Move 2.3 complete month deadline is confirmed", () => {
  const result = analyzeRequest("Please launch by 30 March 2027.");
  const deadline = result.confirmedRequirements.find(
    (item) => item.category === "deadline",
  );

  assert.match(deadline.text, /30 March 2027/);
  assert.equal(
    result.clientQuestions.some((item) =>
      item.question.toLowerCase().includes("target deadline"),
    ),
    false,
  );
});

test("Move 2.3 e-commerce deliverable is normalized", () => {
  const result = analyzeRequest("Build an e-commerce website.");
  const deliverable = result.confirmedRequirements.find(
    (item) => item.category === "deliverable",
  );

  assert.equal(deliverable.text, "Deliverable: e-commerce website");
  assert.equal(deliverable.evidence, "Build an e-commerce website");
  assert.equal(result.draftBrief.projectOverview, "Develop an e-commerce website.");
});

test("Move 2.3 responsive is unclear rather than confirmed", () => {
  const result = analyzeRequest("Build a responsive website.");

  assert.equal(
    result.confirmedRequirements.some(
      (item) => item.category === "constraint",
    ),
    false,
  );
  assert.equal(
    result.unclearRequirements.some((item) =>
      item.reason.includes("responsive"),
    ),
    true,
  );
});

test("Move 2.3 partial deadline is surfaced in the draft brief", () => {
  const result = analyzeRequest("The dead line is jan 2.");

  assert.deepEqual(result.draftBrief.deadlines, [
    "January 2 – Year to be confirmed",
  ]);
  assert.ok(
    result.draftBrief.unresolvedFields.some(
      (item) =>
        item.field === "Deadline year" &&
        item.status === "To be confirmed",
    ),
  );
});
