export function mapDraftToBrief(draft) {
  return {
    projectOverview: draft.projectOverview || "",
    confirmedRequirements: draft.confirmedRequirements || [],
    features: draft.features || [],
    pages: draft.pages || [],
    roles: draft.roles || [],
    design: draft.design || [],
    constraints: draft.constraints || [],
    responsibilities: draft.responsibilities || [],
    deadlines: draft.deadlines || [],
    deliverables: draft.deliverables || [],
    unresolvedFields: draft.unresolvedFields || [],
  };
}

export function updateChecklistItem(items, id, changes) {
  return items.map((item) =>
    item.id === id ? { ...item, ...changes } : item,
  );
}

function appendSection(lines, title, values = [], emptyNote) {
  lines.push("", title);
  if (!values.length) {
    lines.push(`- ${emptyNote}`);
    return;
  }
  values.forEach((value) => lines.push(`- ${value}`));
}

export function buildCopiedBrief(brief, checklist = []) {
  const lines = ["PROJECT BRIEF", "", "Project overview", brief.projectOverview];
  appendSection(lines, "Features", brief.features, "No features identified.");
  appendSection(lines, "Pages / sections", brief.pages, "No pages or sections identified.");
  appendSection(lines, "User roles", brief.roles, "No user roles identified.");
  appendSection(lines, "Design", brief.design, "No design preferences identified.");
  appendSection(
    lines,
    "Constraints",
    brief.constraints,
    "No constraints identified.",
  );
  appendSection(
    lines,
    "Responsibilities",
    brief.responsibilities,
    "No responsibilities identified.",
  );
  appendSection(lines, "Deadlines", brief.deadlines, "No deadlines identified.");
  appendSection(
    lines,
    "Deliverables",
    checklist
      .map((item) => `[${item.confirmed ? "x" : " "}] ${item.text}`),
    "No deliverables identified.",
  );
  lines.push("", "Unresolved fields");
  if (!brief.unresolvedFields.length) {
    lines.push("- No unresolved fields.");
  } else {
    brief.unresolvedFields.forEach((item) => {
      lines.push(`- Field: ${item.field}`);
      lines.push(`  Status: ${item.status}`);
    });
  }
  return lines.join("\n");
}
