import test from "node:test";
import assert from "node:assert/strict";
import { analyzeRequest, VAGUE_TERMS } from "../src/analysis/engine.js";

test("empty request still returns a structured result", () => {
  const result = analyzeRequest("");
  assert.equal(result.originalRequest, "");
  assert.equal(result.confirmedRequirements.length, 0);
});

test("very vague request is not invented as confirmed", () => {
  const result = analyzeRequest("We need something modern and simple.");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.ok(result.unclearRequirements.length >= 2);
});

test("clear request extracts explicit deliverable", () => {
  const request =
    "Build a modern website for our restaurant. Customers should be able to view the menu and contact us. We need it quickly. We will provide the menu text and images. Please launch by 30 March 2027.";
  const result = analyzeRequest(request);

  assert.ok(
    result.confirmedRequirements.some(
      (item) => item.text === "Deliverable: restaurant website",
    ),
  );
  assert.ok(
    result.confirmedRequirements.some(
      (item) => item.text === "Feature: Implement menu viewing",
    ),
  );
  assert.ok(
    result.confirmedRequirements.some(
      (item) => item.text === "Feature: Implement contact functionality",
    ),
  );
  assert.ok(
    result.confirmedRequirements.some(
      (item) => item.text === "Deadline: Launch by 30 March 2027",
    ),
  );
  assert.equal(
    result.confirmedRequirements.filter((item) => item.category === "constraint")
      .length,
    0,
  );
  assert.deepEqual(
    result.deliverablesChecklist.map((item) => item.text),
    [
      "Develop the restaurant website",
      "Implement menu viewing",
      "Implement contact functionality",
      "Incorporate client-provided menu text and images",
    ],
  );
  assert.equal(
    result.clientQuestions[0].question,
    "Which pages or sections should the restaurant website include?",
  );
  assert.ok(
    result.clientQuestions.every(
      (item) => !/\b(?:quickly|deadline)\b/i.test(item.question),
    ),
  );
  assert.ok(
    !result.missingDetails.some(
      (item) => item.area === "Content responsibility",
    ),
  );
});

test("casual noun mention is not a deliverable", () => {
  const result = analyzeRequest("The website is on the table.");
  assert.equal(result.confirmedRequirements.filter((item) => item.category === "deliverable").length, 0);
});

test("explicit feature is confirmed", () => {
  const result = analyzeRequest("The app should include a login.");
  assert.ok(result.confirmedRequirements.some((item) => item.category === "feature"));

  const letResult = analyzeRequest("Let customers view the menu.");
  assert.ok(
    letResult.confirmedRequirements.some(
      (item) => item.text === "Feature: Implement menu viewing",
    ),
  );
});

test("deadline is extracted", () => {
  const result = analyzeRequest("We need a website by 1 April 2027.");
  assert.ok(result.confirmedRequirements.some((item) => item.category === "deadline"));
});

test("missing deadline is reported", () => {
  const result = analyzeRequest("We need a website.");
  assert.ok(result.missingDetails.some((item) => item.area === "Deadline"));
});

test("technology is extracted", () => {
  const result = analyzeRequest("Build it with React and Node.js.");
  assert.ok(result.confirmedRequirements.some((item) => item.category === "technology"));
});

test("every evidence quote exists verbatim", () => {
  const text = "Build  a modern website. We need login. Due by Friday.";
  const result = analyzeRequest(text);
  for (const item of [...result.confirmedRequirements, ...result.unclearRequirements]) {
    assert.ok(text.includes(item.evidence));
  }
});

test("vague terms are de-duplicated", () => {
  const result = analyzeRequest("A modern and modern website.");
  assert.equal(result.vagueTerms.filter((item) => item.term === "modern").length, 1);
});

test("easy to use is recognized", () => {
  const result = analyzeRequest("The app should be easy to use.");
  assert.ok(result.vagueTerms.some((item) => item.term === "easy to use"));
});

test("deliverables checklist starts unchecked", () => {
  const result = analyzeRequest("We need a website and login.");
  assert.ok(result.deliverablesChecklist.every((item) => !item.confirmed));
});

test("questions are de-duplicated", () => {
  const result = analyzeRequest("We need a modern website.");
  assert.equal(
    result.clientQuestions.length,
    new Set(result.clientQuestions.map((item) => item.question.toLowerCase())).size,
  );
});

test("vague term dictionary is configurable and exported", () => {
  assert.ok(VAGUE_TERMS.modern);
  assert.ok(VAGUE_TERMS["easy to use"]);
});

test("draft brief has unresolved fields", () => {
  const result = analyzeRequest("We need a website.");
  assert.ok(result.draftBrief.unresolvedFields.length > 0);
});
