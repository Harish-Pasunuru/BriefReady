import test from "node:test";
import assert from "node:assert/strict";
import { analyzeRequest } from "../src/analysis/engine.js";
import { decodeEntitiesOnce } from "../src/analysis/text.js";

const REQUEST =
  "Build a modern website for our restaurant. Customers should be able to view the menu and contact us. We need it quickly. We will provide the menu text and images. Please launch by 30 March 2027.";

test("Move 2.2 exact overview is evidence-only", () => {
  const result = analyzeRequest(REQUEST);
  assert.equal(
    result.draftBrief.projectOverview,
    "Develop a restaurant website that allows customers to view the menu and contact the restaurant. The client will provide the menu text and images. The target launch date is 30 March 2027.",
  );
});

test("Move 2.2 exact quickly suggestion", () => {
  const result = analyzeRequest(REQUEST);
  const quickly = result.unclearRequirements.find(
    (item) => item.reason.includes("quickly"),
  );
  assert.equal(
    quickly.suggestion,
    "A launch date of 30 March 2027 is already provided. Confirm whether this date satisfies the requested urgency.",
  );
});

test("Move 2.2 brand area has contextual question", () => {
  const result = analyzeRequest(REQUEST);
  assert.ok(
    result.missingDetails.some(
      (item) => item.area === "Brand identity / logo / visual references",
    ),
  );
  assert.ok(
    result.clientQuestions.some(
      (item) =>
        item.question ===
        "Do you have an existing logo, brand colors, or visual references?",
    ),
  );
});

test("Move 2.2 contact method remains unresolved", () => {
  const result = analyzeRequest(REQUEST);
  assert.ok(
    result.draftBrief.unresolvedFields.some(
      (item) => item.field === "Contact method",
    ),
  );
  assert.ok(
    result.clientQuestions.some(
      (item) =>
        item.question ===
        "How should customers contact the restaurant: through a contact form, phone number, email or a combination?",
    ),
  );
});

test("Move 2.2 grouped draft collections", () => {
  const result = analyzeRequest(REQUEST);
  assert.deepEqual(result.draftBrief.features, [
    "Implement menu viewing",
    "Implement contact functionality",
  ]);
  assert.deepEqual(result.draftBrief.constraints, []);
  assert.deepEqual(result.draftBrief.responsibilities, [
    "Client will provide menu text and images.",
  ]);
  assert.deepEqual(result.draftBrief.deadlines, [
    "Launch by 30 March 2027",
  ]);
});

test("entity decoding happens once", () => {
  assert.equal(
    decodeEntitiesOnce("&#x43;ustomers &#X57;e &amp;#x57;e"),
    "Customers We &#x57;e",
  );
});

test("common named entities decode", () => {
  assert.equal(
    decodeEntitiesOnce("A &amp; B &quot;C&quot; &lt;D&gt;"),
    'A & B "C" <D>',
  );
});

test("entity-decoded request remains exact evidence", () => {
  const decoded = decodeEntitiesOnce("&#x43;ustomers should be able to view the menu.");
  const result = analyzeRequest(decoded);
  assert.ok(result.confirmedRequirements.every(
    (item) => decoded.includes(item.evidence),
  ));
});

test("without concrete date, one high-priority deadline question remains", () => {
  const result = analyzeRequest("We need a website quickly.");
  const deadlineQuestions = result.clientQuestions.filter(
    (item) => item.priority === "high" && /deadline|launch date/i.test(item.question),
  );
  assert.equal(deadlineQuestions.length, 1);
});

test("quick and quickly are not double-counted", () => {
  const result = analyzeRequest("We need a quick and quickly website.");
  assert.equal(
    result.vagueTerms.filter((item) => item.term === "quickly").length,
    1,
  );
});
