import { z } from "zod";

const requestSchema = z.object({
  requestText: z
    .string({
      required_error: "requestText is required.",
      invalid_type_error: "requestText must be a string.",
    })
    .trim()
    .min(1, "requestText must not be empty.")
    .max(20_000, "requestText must be at most 20,000 characters."),
});

export function validateRequest(body) {
  const result = requestSchema.safeParse(body);
  if (result.success) {
    return { success: true, data: { requestText: result.data.requestText } };
  }

  return {
    success: false,
    error: result.error.issues[0]?.message || "Invalid request.",
  };
}

export function validateAnalysisEvidence(result) {
  const source = result.originalRequest;
  const evidence = [
    ...result.confirmedRequirements.map((item) => item.evidence),
    ...result.unclearRequirements.map((item) => item.evidence),
    ...result.vagueTerms.map((item) => item.context),
  ];

  return evidence.every(
    (quote) => typeof quote === "string" && source.includes(quote),
  );
}
