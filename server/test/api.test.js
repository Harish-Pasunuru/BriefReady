import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

async function withServer(run) {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("health endpoint reports Move 2", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).move, 2);
  });
});

test("analyze endpoint accepts a valid request", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: "We need a website." }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).originalRequest, "We need a website.");
  });
});

test("missing requestText returns 400", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "INVALID_REQUEST");
  });
});

test("empty requestText returns 400", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: "   " }),
    });
    assert.equal(response.status, 400);
  });
});

test("non-string requestText returns 400", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: 42 }),
    });
    assert.equal(response.status, 400);
  });
});

test("over-long requestText returns 400", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: "x".repeat(20_001) }),
    });
    assert.equal(response.status, 400);
  });
});

test("malformed JSON returns 400", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(response.status, 400);
  });
});

test("unknown route returns 404", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/missing`);
    assert.equal(response.status, 404);
  });
});

test("valid request is trimmed", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: "  We need a website.  " }),
    });
    assert.equal((await response.json()).originalRequest, "We need a website.");
  });
});

test("CORS allows configured origin", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/health`, {
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(response.headers.get("access-control-Allow-origin"), "http://localhost:5173");
  });
});

test("health response has deterministic engine label", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/health`);
    assert.match((await response.json()).engine, /rules-based/);
  });

  test("entity-encoded request is decoded once before analysis", async () => {
    await withServer(async (base) => {
      const response = await fetch(`${base}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText:
            "&#x43;ustomers should be able to view the menu. &amp;#x57;e",
        }),
      });
      const data = await response.json();
      assert.equal(
        data.originalRequest,
        "Customers should be able to view the menu. &#x57;e",
      );
    });
  });
});

test("analysis response includes all required collections", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: "We need a modern website." }),
    });
    const data = await response.json();
    for (const key of ["confirmedRequirements", "unclearRequirements", "missingDetails", "deliverablesChecklist", "clientQuestions", "draftBrief"]) {
      assert.ok(key in data);
    }
  });
});

test("empty JSON object is rejected", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(response.status, 400);
  });
});

test("null body is rejected", async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "null",
    });
    assert.equal(response.status, 400);
  });
});
