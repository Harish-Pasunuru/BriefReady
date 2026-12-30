import test from "node:test";
import assert from "node:assert/strict";
import { analyzeRequest } from "../src/analysis/engine.js";

const REQUEST =
  "Build a modern website for our restaurant. Customers should be able to view the menu and contact us. We need it quickly. We will provide the menu text and images. Please launch by 30 March 2027.";

test("Move 2.1 exact restaurant regression", () => {
  const result = analyzeRequest(REQUEST);
  assert.deepEqual(
    result.deliverablesChecklist.map((item) => item.text),
    [
      "Develop the restaurant website",
      "Implement menu viewing",
      "Implement contact functionality",
      "User role: Customers",
      "Incorporate client-provided menu text and images",
      "Deadline: Launch by 30 March 2027",
    ],
  );
  assert.equal(
    result.clientQuestions[0].question,
    "Which pages or sections should the restaurant website include?",
  );
});

test("Move 2.1 includes the launch date in the checklist", () => {
  const result = analyzeRequest(REQUEST);
  assert.ok(
    result.deliverablesChecklist.some(
      (item) => /30 March 2027/i.test(item.text),
    ),
  );
});
