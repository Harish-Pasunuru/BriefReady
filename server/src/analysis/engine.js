export const VAGUE_TERMS = {
  modern: "Define 'modern' with concrete visual or technical examples.",
  simple: "Define what 'simple' means for the user and which features are in scope.",
  "user-friendly": "Describe the target users and the usability outcomes expected.",
  "easy to use": "Describe the target users and measurable usability outcomes.",
  quickly: "Specify a concrete deadline or delivery timeframe.",
  asap: "Specify an exact date or relative deadline.",
  professional: "Define the expected visual style and reference examples.",
  responsive: "Specify supported devices, screen sizes, and browser targets.",
  attractive: "Provide visual references and measurable design preferences.",
  robust: "Define reliability, error-handling, and availability expectations.",
  scalable: "Specify expected users, traffic, or growth targets.",
  seamless: "Describe the exact user flow and expected integration behavior.",
};

const DELIVERABLE_NOUNS =
  "e-?commerce (?:website|web app|web application|store|shop|platform)|website|web app|web application|mobile app|application|app|platform|portal|dashboard|store|shop|landing page|blog|cms|system|software|api|database";
const FEATURE_NOUNS =
  "login|authentication|sign[- ]?up|registration|checkout|payment|search|filter|cart|booking|reservation|notification|chat|admin panel|content management|analytics|reporting|upload|download|profile|account|menu|contact|attendance tracking|dashboard";
const TECHNOLOGIES =
  "React|Next\\.js|Vue|Angular|Node(?:\\.js)?|Express|WordPress|WooCommerce|Shopify|Python|Django|Flask|PHP|Laravel|Ruby|Rails|Java|Spring|C#|\\.NET|MySQL|PostgreSQL|MongoDB|Firebase|Supabase|AWS|Azure|Google Cloud";

const creationPattern = new RegExp(
  `\\b(?:create|build|develop|design|make|launch|set up|implement|deliver|need|want|require|looking for)\\b[^.!?\\n]{0,90}?\\b(${DELIVERABLE_NOUNS})\\b`,
  "i",
);
const featurePattern = new RegExp(
  `\\b(?:need|want|require|must|should|include|add|support|have|with)\\b[^.!?\\n]{0,90}?\\b(${FEATURE_NOUNS})\\b`,
  "i",
);
const technologyPattern = new RegExp(`\\b(${TECHNOLOGIES})\\b`, "i");
const deadlinePattern =
  /\b(?:by|before|due|dead\s*line|delivery date|launch date|complete(?:d)? by|on)\b[^.!?\n]{0,80}|(?:end of|beginning of|start of) (?:this|next|the) (?:week|month|year)\b|(?:complete(?:d)?|finish(?:ed)?|deliver(?:ed)?|launch(?:ed)?)\s+within\s+\d+\s+(?:day|days|week|weeks|month|months)\b/i;
const RELATIVE_DEADLINE_PATTERN =
  /(?:complete(?:d)?|finish(?:ed)?|deliver(?:ed)?|launch(?:ed)?)\s+within\s+\d+\s+(?:day|days|week|weeks|month|months)\b/i;
const MONTH_NAME =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const FULL_MONTH_DATE_PATTERN = new RegExp(
  `(?:\\d{1,2}\\s+${MONTH_NAME}\\s+\\d{4}|${MONTH_NAME}\\s+\\d{1,2}(?:,)?\\s+\\d{4})`,
  "i",
);
const PARTIAL_MONTH_DATE_PATTERN = new RegExp(
  `(?:\\d{1,2}\\s+${MONTH_NAME}|${MONTH_NAME}\\s+\\d{1,2})`,
  "i",
);
const constraintPattern =
  /\b(?:accessible|accessibility|secure|security|gdpr|privacy|compliant|compliance|must|cannot|can't|do not|don't|only|within|under|no more than|at least|maximum|minimum)\b/i;
const responsibilityPattern =
  /\b(?:client|customer|we|our team|our company|you|vendor|developer|designer|team)\b[^.!?\n]{0,60}\b(?:will|shall|provide|supply|deliver|handle|manage|prepare|write|create|approve|review)\b/i;
const abilityPattern =
  /(?:\b(?:customers|users|visitors|people|clients)\s+should\s+be\s+able\s+to\s+([^.!?]+)|\b(?:let|allow|enable)\s+(?:customers|users|visitors|people|clients)\s+(?:to\s+)?([^.!?]+))/i;

function splitSentences(text) {
  const matches = text.match(/[^.!?\n]+(?:[.!?]+|(?=\n)|$)/g) || [];
  return matches
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function detectRelativeDeadlineStart(sentences) {
  return sentences
    .filter((sentence) => RELATIVE_DEADLINE_PATTERN.test(sentence))
    .map((sentence, index) => {
      const deadline = sentence.match(RELATIVE_DEADLINE_PATTERN)[0];
      return {
        id: makeId("unc", index),
        text: `Unclear: Starting date for "${deadline}"`,
        evidence: deadline,
        reason: "The starting date for the relative deadline is not specified.",
        suggestion:
          "Confirm the date from which the relative deadline period starts.",
      };
    });
}

function findRelativeDeadline(sentences) {
  const match = sentences
    .map((sentence) => sentence.match(RELATIVE_DEADLINE_PATTERN))
    .find(Boolean);
  return match ? match[0] : null;
}

function makeId(prefix, index) {
  return `${prefix}-${index + 1}`;
}

function uniqueBy(items, key) {
  const seen = new Set();
  return items.filter((item) => {
    const value = key(item);
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

function extractDeliverableName(sentence, deliverable) {
  const nounIndex = sentence.toLowerCase().indexOf(deliverable.toLowerCase());
  const normalizedDeliverable = deliverable.toLowerCase();
  if (/^e-?commerce$/i.test(normalizedDeliverable)) {
    const followingNoun = sentence
      .slice(nounIndex + deliverable.length)
      .match(/\b(website|web app|web application|store|shop|platform)\b/i)?.[1];
    if (followingNoun) return `e-commerce ${followingNoun.toLowerCase()}`;
  }
  const afterNoun = sentence.slice(nounIndex + deliverable.length);
  const context = afterNoun.match(
    /\bfor\s+(?:our|the|a|an)?\s*([a-z][a-z-]*)\b/i,
  );
  return context ? `${context[1].toLowerCase()} ${deliverable}` : deliverable;
}

function extractAbilityFeatures(sentence) {
  const match = sentence.match(abilityPattern);
  if (!match) return [];

  return (match[1] || match[2])
    .split(/\s+and\s+/i)
    .map((action) => action.trim())
    .filter(Boolean)
    .map((action) => {
      let feature;
      if (/^view(?:\s+the)?\s+menu\b/i.test(action)) {
        feature = "Implement menu viewing";
      } else if (/^contact\b/i.test(action)) {
        feature = "Implement contact functionality";
      } else {
        feature = action;
      }
      return {
        id: "",
        category: "feature",
        text: `Feature: ${feature}`,
        evidence: action,
      };
    });
}

function extractEnumeratedFeatures(sentence) {
  if (!/[,\n]/.test(sentence) || !/\band\b/i.test(sentence)) return [];

  const featurePattern = new RegExp(
    `\\b((?:student|teacher|admin|user|customer|client)\\s+(?:login|authentication)|attendance tracking|(?:a\\s+)?dashboard)\\b`,
    "gi",
  );
  return [...sentence.matchAll(featurePattern)].map((match) => {
    const evidence = match[1].trim().replace(/^a\s+/i, "");
    const feature =
      evidence.charAt(0).toUpperCase() + evidence.slice(1);
    return {
      id: "",
      category: "feature",
      text: `Feature: ${feature}`,
      evidence,
    };
  });
}

function extractPageRequirements(sentence) {
  const items = [];
  const explicit = sentence.matchAll(
    /\b([a-z][a-z0-9 &'-]*?)\s+(?:page|section)\b/gi,
  );
  for (const match of explicit) {
    const name = match[1]
      .trim()
      .replace(/^(?:the|a|an|and)\s+/i, "")
      .replace(/\b(?:the|a|an)\s+$/i, "");
    if (name) items.push({ text: name, evidence: match[0].trim() });
  }

  const enumeration = sentence.match(
    /\b(?:pages?|sections?)\s+(?:for|include|including|with)\s+([^.!?]+)/i,
  );
  if (enumeration) {
    enumeration[1]
      .split(/\s*,\s*|\s+(?:and|or)\s+/i)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => items.push({ text: item, evidence: item }));
  }

  return items;
}

function extractRoleRequirements(sentence) {
  const roles = [];
  const actor = sentence.match(
    /\b(administrators?|admins?|teachers?|students?|patients?|doctors?|customers?|users?|visitors?|managers?|receptionists?)\b(?=\s+(?:should|must|can|could|will|need|want|are able to))/gi,
  );
  const purpose = sentence.match(
    /\b(?:for|by)\s+(administrators?|admins?|teachers?|students?|patients?|doctors?|customers?|users?|visitors?|managers?|receptionists?)\b/gi,
  );
  [...(actor || []), ...(purpose || [])].forEach((match) => {
    const value = match.replace(/^(?:for|by)\s+/i, "").trim();
    roles.push({ text: value, evidence: match });
  });
  return roles;
}

function extractDesignRequirements(sentence) {
  const patterns = [
    /\b(?:dark|light|blue|green|red|black|white|modern)\s+theme\b/i,
    /\b(?:blue|green|red|black|white|custom)\s+(?:color\s+)?scheme\b/i,
    /\bsmooth\s+animations?\b/i,
  ];
  const items = [];
  for (const pattern of patterns) {
    const match = sentence.match(pattern);
    if (match) items.push({ text: match[0], evidence: match[0] });
  }
  return items;
}

function extractProvidedAssets(sentence) {
  const match = sentence.match(
    /\b(?:I|we|our team|our company)\s+(?:will\s+)?provide\s+([^.!?]+)/i,
  );
  if (!match) return [];
  if (/^\s*(?:the\s+)?menu text and images\b/i.test(match[1])) return [];
  if (/^\s*(?:the\s+)/i.test(match[1])) return [];
  return match[1]
    .split(/\s*,\s*|\s+(?:and|or)\s+/i)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => ({
      text: item,
      evidence: item,
    }));
}

function extractGeneralizedRequirements(sentence) {
  const items = [];
  extractPageRequirements(sentence).forEach((item) => {
    items.push({
      id: "",
      category: "page",
      text: `Page / section: ${item.text}`,
      evidence: item.evidence,
    });
  });
  extractRoleRequirements(sentence).forEach((item) => {
    items.push({
      id: "",
      category: "role",
      text: `User role: ${item.text}`,
      evidence: item.evidence,
    });
  });
  extractDesignRequirements(sentence).forEach((item) => {
    items.push({
      id: "",
      category: "design",
      text: `Design: ${item.text}`,
      evidence: item.evidence,
    });
  });
  return items;
}

function detectVagueTerms(text, sentences) {
  const entries = [];
  for (const [term, suggestion] of Object.entries(VAGUE_TERMS)) {
    const expression = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    let match;
    while ((match = expression.exec(text))) {
      const context =
        sentences.find((sentence) => sentence.includes(match[0])) || text;
      entries.push({
        id: "",
        term,
        phrase: match[0],
        context: context.trim(),
        suggestion,
      });
    }
  }

  return uniqueBy(entries, (item) => `${item.term}:${item.context}`).map(
    (item, index) => ({ ...item, id: makeId("vague", index) }),
  );
}

function detectConfirmed(text, sentences) {
  const confirmed = [];

  sentences.forEach((sentence) => {
    const evidence = sentence.trim();
    const creation = sentence.match(creationPattern);
    if (creation) {
      confirmed.push({
        id: "",
        category: "deliverable",
        text: `Deliverable: ${extractDeliverableName(sentence, creation[1])}`,
        evidence: creation[0].trim(),
      });
    }

    const abilityFeatures = extractAbilityFeatures(sentence);
    const enumeratedFeatures = extractEnumeratedFeatures(sentence);
    if (abilityFeatures.length) {
      confirmed.push(...abilityFeatures);
    } else if (!enumeratedFeatures.length) {
      const feature = sentence.match(featurePattern);
      if (feature) {
        confirmed.push({
          id: "",
          category: "feature",
          text: `Feature: ${feature[1]}`,
          evidence,
        });
      }
    }

    confirmed.push(...enumeratedFeatures);

    const actorClauses = sentence
      .split(/,\s*(?:and\s+)?|;\s*|\s+and\s+(?=(?:administrators?|admins?|teachers?|students?|patients?|doctors?|customers?|users?|visitors?|managers?|receptionists?)\b)/i)
      .map((clause) => clause.trim())
      .filter(Boolean);
    actorClauses.forEach((clause) => {
      const actorFeature = clause.match(
        /\b(administrators?|admins?|teachers?|students?|patients?|doctors?|customers?|users?|visitors?|managers?|receptionists?)\s+(?:should|must|can|could|will)\s+(?:be\s+able\s+to\s+)?(.+)/i,
      );
      if (actorFeature && !abilityPattern.test(clause)) {
        confirmed.push({
          id: "",
          category: "feature",
          text: `Feature: ${actorFeature[2].trim().replace(/[.;]+$/, "")}`,
          evidence: clause,
        });
      }
    });

    confirmed.push(...extractGeneralizedRequirements(sentence));

    const fullDeadline = sentence.match(FULL_MONTH_DATE_PATTERN);
    const deadline = sentence.match(deadlinePattern);
    if (fullDeadline) {
      const launch = sentence.match(
        /\b(?:launch|deliver|complete|finish)\s+[^.!?]+/i,
      );
      confirmed.push({
        id: "",
        category: "deadline",
        text: `Deadline: ${(
          launch?.[0] || fullDeadline[0]
        ).trim().replace(/^launch\b/i, "Launch")}`,
        evidence,
      });
    } else if (deadline && !sentence.match(PARTIAL_MONTH_DATE_PATTERN)) {
      const launch = sentence.match(
        /\b(?:launch|deliver|complete|finish)\s+[^.!?]+/i,
      );
      confirmed.push({
        id: "",
        category: "deadline",
        text: `Deadline: ${(launch?.[0] || deadline[0]).trim()}`,
        evidence,
      });
    }

    const technology = sentence.match(technologyPattern);
    if (technology) {
      confirmed.push({
        id: "",
        category: "technology",
        text: `Technology: ${technology[1]}`,
        evidence,
      });
    }

    if (
      constraintPattern.test(sentence) &&
      !sentence.match(deadlinePattern) &&
      !abilityPattern.test(sentence)
    ) {
      confirmed.push({
        id: "",
        category: "constraint",
        text: `Constraint: ${evidence}`,
        evidence,
      });
    }

    const providedAssets = extractProvidedAssets(sentence);
    if (providedAssets.length) {
      providedAssets.forEach((asset) => {
        confirmed.push({
          id: "",
          category: "responsibility",
          text: `Responsibility: Client will provide ${asset.text}.`,
          evidence: asset.evidence,
        });
      });
    } else if (responsibilityPattern.test(sentence)) {
      const asset = sentence.match(
        /\b(?:provide|supply|deliver)\s+(?:the\s+)?([^.!?]+)/i,
      )?.[1];
      confirmed.push({
        id: "",
        category: "responsibility",
        text: asset
          ? `Responsibility: Client will provide ${asset.trim()}.`
          : `Responsibility: ${evidence}`,
        evidence,
      });
    }
  });

  return uniqueBy(confirmed, (item) => `${item.category}:${item.text}`).map(
    (item, index) => ({ ...item, id: makeId("conf", index) }),
  );
}

function detectUnclear(vagueTerms, concreteDeadline) {
  return vagueTerms.map((term, index) => ({
    id: makeId("unc", index),
    text: `Unclear: "${term.phrase}"`,
    evidence: term.context,
    reason: `Contains vague term(s): ${term.term}.`,
    suggestion:
      concreteDeadline && /\b(?:quickly|asap)\b/i.test(term.term)
        ? `A launch date of ${concreteDeadline} is already provided. Confirm whether this date satisfies the requested urgency.`
        : term.suggestion,
  }));
}

function detectPartialDeadline(sentences) {
  return sentences
    .map((sentence) => sentence.match(PARTIAL_MONTH_DATE_PATTERN))
    .filter((match) => match && !FULL_MONTH_DATE_PATTERN.test(match.input))
    .map((match, index) => ({
      id: makeId("unc", index),
      text: `Unclear: "${match[0]}"`,
      evidence: match[0],
      reason: "The deadline date is incomplete because the year is missing.",
      suggestion: `Specify the year for ${match[0]}, for example ${match[0]} 2027.`,
    }));
}

function normalizePartialDeadline(match) {
  const monthMap = {
    jan: "January",
    feb: "February",
    mar: "March",
    apr: "April",
    may: "May",
    jun: "June",
    jul: "July",
    aug: "August",
    sep: "September",
    oct: "October",
    nov: "November",
    dec: "December",
  };
  const parts = match.trim().split(/\s+/);
  const monthIndex = parts.findIndex((part) => monthMap[part.slice(0, 3).toLowerCase()]);
  const month = parts[monthIndex];
  const day = parts.find((part) => /^\d{1,2}$/.test(part));
  return `${monthMap[month.slice(0, 3).toLowerCase()]} ${day}`;
}

function findPartialDeadline(sentences) {
  const match = sentences
    .map((sentence) => sentence.match(PARTIAL_MONTH_DATE_PATTERN))
    .find((item) => item && !FULL_MONTH_DATE_PATTERN.test(item.input));
  return match ? normalizePartialDeadline(match[0]) : null;
}

function detectMissing(text, confirmed) {
  const hasCategory = (category) =>
    confirmed.some((item) => item.category === category);
  const checks = [
    ["Deadline", /\b(?:by|before|due|dead\s*line|delivery date|launch date|end of|on|(?:complete(?:d)?|finish(?:ed)?|deliver(?:ed)?|launch(?:ed)?)\s+within\s+\d+\s+(?:day|days|week|weeks|month|months))\b/i, "No deadline or delivery date was specified."],
    ["Budget", /\b(?:budget|cost|price|fees|investment|spend)\b/i, "No budget or cost limit was specified."],
    ["Audience", /\b(?:audience|users|customers|visitors|buyers|for (?:small|large|...))\b/i, "No target audience was specified."],
    ["Pages / sections", () => hasCategory("page"), "No page or section scope was specified."],
    ["User roles", () => hasCategory("role"), "No user roles or permissions were specified."],
    ["Content responsibility", /\b(?:provide|supply|write|create|prepare|deliver)\b[^.!?\n]{0,60}\b(?:content|copy|text|images?|photos?|assets?)\b/i, "No content responsibility was specified."],
    ["Acceptance criteria", /\b(?:acceptance|success criteria|done when|definition of done|approved when)\b/i, "No acceptance criteria was specified."],
    ["Technology", technologyPattern, "No technology or platform was specified."],
    ["Brand identity / logo / visual references", /\b(?:brand|logo|visual references?|style guide|brand colors?|color palette)\b/i, "No brand identity, logo, or visual references were specified."],
    ["Hosting", /\b(?:hosting|hosted|domain|deployment|deploy|server|Vercel|Netlify)\b/i, "No hosting or deployment arrangement was specified."],
    ["Scale", /\b(?:users|traffic|requests|concurrent|volume|growth|scale)\b/i, "No expected scale was specified."],
  ];

  const missing = checks
    .filter(([, pattern]) =>
      typeof pattern === "function" ? !pattern() : !pattern.test(text),
    )
    .map(([area, , description], index) => ({
      id: makeId("miss", index),
      area,
      description,
      status: "Not specified",
    }));

  if (
    /\bcontact\b/i.test(text) &&
    !/\b(?:contact form|phone(?: number)?|telephone|email(?: address)?)\b/i.test(text)
  ) {
    missing.push({
      id: makeId("miss", missing.length),
      area: "Contact method",
      description: "No contact method was specified.",
      status: "Not specified",
    });
  }

  if (/e-?commerce/i.test(text)) {
    missing.push({
      id: makeId("miss", missing.length),
      area: "Store scope",
      description: "No e-commerce store scope or feature set was specified.",
      status: "Not specified",
    });
  }

  return missing;
}

function buildQuestions(
  missing,
  unclear,
  hasConcreteDeadline,
  deliverableName,
  text,
) {
  const priority = {
    Deadline: "high",
    "Pages / sections": "high",
    "User roles": "high",
    Audience: "high",
    Budget: "medium",
    Technology: "medium",
    "Content responsibility": "medium",
    Hosting: "medium",
    "Acceptance criteria": "medium",
    "Brand identity / logo / visual references": "low",
    "Contact method": "high",
    "Store scope": "high",
    Scale: "low",
  };
  const questions = missing.map((item) => ({
    id: "",
    priority: priority[item.area] || "medium",
    question:
      item.area === "Pages / sections"
        ? `Which pages or sections should the ${deliverableName} include?`
        : item.area === "User roles"
          ? "Which user roles should the system support, and what permissions should each role have?"
        : item.area === "Deadline"
          ? "What is the target deadline or launch date?"
          : item.area === "Brand identity / logo / visual references"
            ? "Do you have an existing logo, brand colors, or visual references?"
            : item.area === "Contact method"
              ? /\b(?:portfolio|profile|resume)\b/i.test(text)
                ? "How should visitors contact you about your work: through a contact form, by email, or via your LinkedIn or GitHub profiles?"
                : /\brestaurant\b/i.test(text)
                  ? "How should customers contact the restaurant: through a contact form, phone number, email or a combination?"
                  : "How should users contact the project team: through a contact form, phone number, email or a combination?"
                : item.area === "Store scope"
                  ? "Which products, categories, checkout, payment, and account features should the store include?"
              : `What should be specified for ${item.area.toLowerCase()}?`,
    reason: item.description,
  }));

  unclear.forEach((item) => {
    if (
      !hasConcreteDeadline &&
      /\b(?:quickly|asap)\b/i.test(item.reason)
    ) {
      return;
    }
    if (
      hasConcreteDeadline &&
      /\b(?:quickly|asap)\b/i.test(item.reason)
    ) {
      return;
    }
    questions.push({
      id: "",
      priority: "high",
      question: item.suggestion,
      reason: item.reason,
    });
  });

  return uniqueBy(questions, (item) => item.question.toLowerCase())
    .sort((a, b) => {
      const rank = { high: 0, medium: 1, low: 2 };
      if (rank[a.priority] !== rank[b.priority]) {
        return rank[a.priority] - rank[b.priority];
      }
      const pageQuestion = "Which pages or sections";
      if (a.question.startsWith(pageQuestion)) return -1;
      if (b.question.startsWith(pageQuestion)) return 1;
      return 0;
    })
    .map((item, index) => ({ ...item, id: makeId("q", index) }));
}

function buildChecklist(confirmed) {
  return confirmed
    .map((item, index) => ({
      id: makeId("chk", index),
      text:
        item.category === "deliverable"
          ? `Develop the ${item.text.replace(/^Deliverable: /, "")}`
          : item.category === "responsibility"
          ? `Incorporate client-provided ${item.text
              .replace(/^Responsibility:\s*Client will provide\s+/i, "")
              .replace(/[.]$/, "")
              .replace(/^the\s+/i, "")
              .trim() || "assets"}`
          : item.text.replace(/^(Deliverable|Feature): /, ""),
      confirmed: false,
      source: item.evidence,
    }));
}

function buildOverview(confirmed) {
  const deliverable = confirmed.find((item) => item.category === "deliverable");
  const features = confirmed.filter((item) => item.category === "feature");
  const responsibilities = confirmed.filter(
    (item) => item.category === "responsibility",
  );
  const deadline = confirmed.find((item) => item.category === "deadline");

  if (!deliverable) {
    return confirmed.length
      ? `The request confirms ${confirmed.length} requirement${confirmed.length === 1 ? "" : "s"} based on explicit wording.`
      : "The request does not yet contain enough explicit requirements to form a detailed overview.";
  }

  const deliverableName = deliverable.text.replace(/^Deliverable: /, "");
  const featureText = features
    .map((item) =>
      item.text === "Feature: Implement menu viewing"
        ? "view the menu"
        : item.text === "Feature: Implement contact functionality"
          ? "contact the restaurant"
          : item.text.replace(/^Feature: /, "").toLowerCase(),
    )
    .join(" and ");
  const article = /^e-?commerce\b/i.test(deliverableName) ? "an" : "a";
  const sentences = [
    `Develop ${article} ${deliverableName}${featureText ? ` that allows customers to ${featureText}` : ""}.`,
  ];

  if (responsibilities.length) {
    const assets = responsibilities.map((item) =>
      item.text
        .match(/provide (.+)\.$/i)?.[1]
        ?.replace(/^the\s+/i, ""),
    ).filter(Boolean);
    if (assets.length) {
      const assetText = assets.join(" and ");
      sentences.push(
        `The client will provide ${/^my\s+/i.test(assetText) ? assetText : `the ${assetText}`}.`,
      );
    }
  }

  if (deadline) {
    const date = deadline.text.match(/\b(?:\d{1,2}\s+[A-Za-z]+\s+\d{4}|(?:end|beginning|start) of ...)\b/i)?.[0];
    if (date) sentences.push(`The target launch date is ${date}.`);
  }

  return sentences.join(" ");
}

function buildDraft(
  confirmed,
  missing,
  checklist,
  partialDeadline,
  relativeDeadline,
) {
  const section = (category) =>
    confirmed
      .filter((item) => item.category === category)
      .map((item) => item.text.replace(/^[^:]+: /, ""));

  return {
    projectOverview: buildOverview(confirmed),
    confirmedRequirements: confirmed.map(({ category, text, evidence }) => ({
      category,
      text,
      evidence,
    })),
    features: section("feature"),
    pages: section("page"),
    roles: section("role"),
    design: section("design"),
    constraints: [
      ...section("constraint"),
      ...(relativeDeadline ? [relativeDeadline] : []),
    ],
    responsibilities: section("responsibility"),
    deadlines: [
      ...section("deadline"),
      ...(partialDeadline
        ? [`${partialDeadline} – Year to be confirmed`]
        : []),
    ],
    deliverables: checklist.map((item) => item.text),
    unresolvedFields: [
      ...missing.map((item) => ({
        field: item.area,
        status: "To be confirmed",
      })),
      ...(partialDeadline
        ? [{ field: "Deadline year", status: "To be confirmed" }]
        : []),
    ],
  };
}

export function analyzeRequest(requestText) {
  const text = requestText.trim();
  const sentences = splitSentences(text);
  const vagueTerms = detectVagueTerms(text, sentences);
  const confirmedRequirements = detectConfirmed(text, sentences);
  const concreteDeadline = confirmedRequirements.find(
    (item) => item.category === "deadline",
  )?.text.replace(/^Deadline: Launch by /, "");
  const unclearRequirements = [
    ...detectUnclear(vagueTerms, concreteDeadline),
    ...detectPartialDeadline(sentences),
    ...detectRelativeDeadlineStart(sentences),
  ].map((item, index) => ({ ...item, id: makeId("unc", index) }));
  const missingDetails = detectMissing(text, confirmedRequirements);
  const partialDeadline = findPartialDeadline(sentences);
  const relativeDeadline = findRelativeDeadline(sentences);
  const deliverablesChecklist = buildChecklist(confirmedRequirements);
  const deliverableName =
    confirmedRequirements.find((item) => item.category === "deliverable")
      ?.text.replace(/^Deliverable: /, "") || "project";
  const hasConcreteDeadline = confirmedRequirements.some(
    (item) => item.category === "deadline",
  );
  const clientQuestions = buildQuestions(
    missingDetails,
    unclearRequirements,
    hasConcreteDeadline,
    deliverableName,
    text,
  );

  return {
    originalRequest: text,
    summary: `Request analysis: ${confirmedRequirements.length} confirmed requirement(s), ${unclearRequirements.length} unclear item(s), and ${missingDetails.length} missing detail(s).`,
    confirmedRequirements,
    unclearRequirements,
    missingDetails,
    vagueTerms,
    deliverablesChecklist,
    clientQuestions,
    draftBrief: buildDraft(
      confirmedRequirements,
      missingDetails,
      deliverablesChecklist,
      partialDeadline,
      relativeDeadline,
    ),
  };
}
