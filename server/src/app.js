import cors from "cors";
import express from "express";
import { analyzeRequest } from "./analysis/engine.js";
import { decodeEntitiesOnce } from "./analysis/text.js";
import {
  validateAnalysisEvidence,
  validateRequest,
} from "./analysis/validation.js";

export function createApp({ clientOrigin = "http://localhost:5173" } = {}) {
  const app = express();

  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({
      status: "ok",
      service: "briefready-server",
      move: 2,
      version: "2.2",
      engine: "rules-based (deterministic, no external model API)",
    });
  });

  app.post("/api/analyze", (request, response) => {
    const decodedBody =
      request.body && typeof request.body.requestText === "string"
        ? {
            ...request.body,
            requestText: decodeEntitiesOnce(request.body.requestText),
          }
        : request.body;
    const parsed = validateRequest(decodedBody);
    if (!parsed.success) {
      return response.status(400).json({
        status: "error",
        message: parsed.error,
        code: "INVALID_REQUEST",
      });
    }

    const result = analyzeRequest(parsed.data.requestText);
    if (!validateAnalysisEvidence(result)) {
      return response.status(500).json({
        status: "error",
        message: "Analysis evidence validation failed.",
        code: "ANALYSIS_VALIDATION_FAILED",
      });
    }

    console.log(`Analyzed request (${parsed.data.requestText.length} characters)`);
    return response.json(result);
  });

  app.use((error, _request, response, next) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
      return response.status(400).json({
        status: "error",
        message: "Request body contains malformed JSON.",
        code: "INVALID_REQUEST",
      });
    }
    return next(error);
  });

  app.use((_request, response) => {
    response.status(404).json({
      status: "error",
      message: "Route not found.",
      code: "NOT_FOUND",
    });
  });

  return app;
}

export default createApp();
