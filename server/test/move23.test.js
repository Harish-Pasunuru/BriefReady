import test from "node:test";
import assert from "node:assert/strict";
import { analyzeRequest } from "../src/analysis/engine.js";
import { decodeEntitiesOnce } from "../src/analysis/text.js";

const deliverableCases = [
  ["Build a modern website.", "Build a modern website"],
  ["Create a web app.", "Create a web app"],
  ["Develop a mobile app.", "Develop a mobile app"],
  ["Design an application.", "Design an application"],
  ["Make a platform.", "Make a platform"],
  ["Build a portal.", "Build a portal"],
  ["Create a dashboard.", "Create a dashboard"],
  ["Develop a store.", "Develop a store"],
  ["Build a shop.", "Build a shop"],
  ["Create a landing page.", "Create a landing page"],
  ["Build a blog.", "Build a blog"],
  ["Develop a CMS.", "Develop a CMS"],
  ["Create a system.", "Create a system"],
];

deliverableCases.forEach(([request, expected], index) => {
  test(`Move 2.3 deliverable evidence ${index + 1}`, () => {
    const result = analyzeRequest(request);
    const item = result.confirmedRequirements.find(
      (finding) => finding.category === "deliverable",
    );
    assert.equal(item.evidence, expected);
  });
});

const abilityCases = [
  ["view the menu", "view the menu"],
  ["contact us", "contact us"],
  ["view menu", "view menu"],
  ["contact the restaurant", "contact the restaurant"],
  ["contact via email", "contact via email"],
  ["view our menu", "view our menu"],
  ["contact your team", "contact your team"],
  ["view the full menu", "view the full menu"],
  ["contact support", "contact support"],
  ["view menu and contact us", "view menu"],
  ["view the menu and contact us", "view the menu"],
  ["contact us and view the menu", "contact us"],
  ["view the menu and contact the restaurant", "view the menu"],
];

abilityCases.forEach(([action, expected], index) => {
  test(`Move 2.3 ability evidence ${index + 1}`, () => {
    const result = analyzeRequest(
      `Customers should be able to ${action}.`,
    );
    const item = result.confirmedRequirements.find(
      (finding) => finding.category === "feature",
    );
    assert.equal(item.evidence, expected);
  });
});

const entityCases = [
  ["&#x43;ustomers", "Customers"],
  ["&#X57;e", "We"],
  ["&#65;", "A"],
  ["&amp;", "&"],
  ["&lt;", "<"],
  ["&gt;", ">"],
  ["&quot;", '"'],
  ["&apos;", "'"],
  ["&nbsp;", " "],
  ["&amp;#x57;e", "&#x57;e"],
  ["&#x26;#x57;e", "&#x57;e"],
  ["&#38;#x57;e", "&#x57;e"],
  ["&unknown;", "&unknown;"],
];

entityCases.forEach(([encoded, decoded], index) => {
  test(`Move 2.3 entity decoding ${index + 1}`, () => {
    assert.equal(decodeEntitiesOnce(encoded), decoded);
  });
});
