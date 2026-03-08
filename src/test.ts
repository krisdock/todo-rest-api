import * as http from "http";
import { app } from "./index";

// ---- Configuration ----

const TEST_PORT = 3001;
const BASE_URL = `http://localhost:${TEST_PORT}`;

// ---- Simple assertion helpers ----

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string): void {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    failed++;
  }
}

// ---- HTTP helper ----

interface HttpResponse {
  status: number;
  body: unknown;
}

function request(
  method: string,
  path: string,
  body?: unknown
): Promise<HttpResponse> {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : undefined;

    const options: http.RequestOptions = {
      hostname: "localhost",
      port: TEST_PORT,
      path,
      method,
      headers: {
        "Content-Type": "application/json",
        ...(payload !== undefined ? { "Content-Length": Buffer.byteLength(payload) } : {}),
      },
    };

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk: Buffer) => {
        data += chunk.toString();
      });
      res.on("end", () => {
        let parsed: unknown = null;
        if (data.trim() !== "") {
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = data;
          }
        }
        resolve({ status: res.statusCode ?? 0, body: parsed });
      });
    });

    req.on("error", reject);

    if (payload !== undefined) {
      req.write(payload);
    }

    req.end();
  });
}

// ---- Test suites ----

async function runTests(): Promise<void> {
  console.log("\nRunning Todo API tests...\n");

  // ---- POST /api/todos — create a todo ----
  console.log("Test: POST /api/todos creates a todo");
  {
    const res = await request("POST", "/api/todos", { title: "Buy milk" });
    assertEqual(res.status, 201, "status is 201");
    const body = res.body as Record<string, unknown>;
    assert(typeof body.id === "string" && body.id.length > 0, "id is a non-empty string");
    assertEqual(body.title, "Buy milk", "title matches");
    assertEqual(body.completed, false, "completed is false");
    assert(typeof body.created_at === "string", "created_at is a string");

    // Save for later tests
    createdId = body.id as string;
  }

  // ---- GET /api/todos — list all todos ----
  console.log("\nTest: GET /api/todos returns array");
  {
    const res = await request("GET", "/api/todos");
    assertEqual(res.status, 200, "status is 200");
    assert(Array.isArray(res.body), "body is an array");
    const arr = res.body as unknown[];
    assert(arr.length >= 1, "array has at least one item");
  }

  // ---- GET /api/todos/:id — get a todo by id ----
  console.log("\nTest: GET /api/todos/:id returns the todo");
  {
    const res = await request("GET", `/api/todos/${createdId}`);
    assertEqual(res.status, 200, "status is 200");
    const body = res.body as Record<string, unknown>;
    assertEqual(body.id, createdId, "id matches");
    assertEqual(body.title, "Buy milk", "title matches");
  }

  // ---- PATCH /api/todos/:id — update a todo ----
  console.log("\nTest: PATCH /api/todos/:id updates the todo");
  {
    const res = await request("PATCH", `/api/todos/${createdId}`, {
      title: "Buy oat milk",
      completed: true,
    });
    assertEqual(res.status, 200, "status is 200");
    const body = res.body as Record<string, unknown>;
    assertEqual(body.title, "Buy oat milk", "title is updated");
    assertEqual(body.completed, true, "completed is updated to true");
  }

  // ---- DELETE /api/todos/:id — delete a todo ----
  console.log("\nTest: DELETE /api/todos/:id returns 204");
  {
    const res = await request("DELETE", `/api/todos/${createdId}`);
    assertEqual(res.status, 204, "status is 204");
  }

  // ---- POST /api/todos with missing title returns 400 ----
  console.log("\nTest: POST /api/todos with missing title returns 400");
  {
    const res1 = await request("POST", "/api/todos", {});
    assertEqual(res1.status, 400, "status is 400 when title is absent");

    const res2 = await request("POST", "/api/todos", { title: "" });
    assertEqual(res2.status, 400, "status is 400 when title is empty string");

    const res3 = await request("POST", "/api/todos", { title: "   " });
    assertEqual(res3.status, 400, "status is 400 when title is whitespace-only");
  }

  // ---- GET /api/todos/:id with invalid id returns 404 ----
  console.log("\nTest: GET /api/todos/:id with invalid id returns 404");
  {
    const res = await request("GET", "/api/todos/nonexistent-id-12345");
    assertEqual(res.status, 404, "status is 404 for unknown id");
  }

  // ---- PATCH /api/todos/:id with invalid id returns 404 ----
  console.log("\nTest: PATCH /api/todos/:id with invalid id returns 404");
  {
    const res = await request("PATCH", "/api/todos/nonexistent-id-12345", { title: "X" });
    assertEqual(res.status, 404, "status is 404 for unknown id");
  }

  // ---- DELETE /api/todos/:id with invalid id returns 404 ----
  console.log("\nTest: DELETE /api/todos/:id with invalid id returns 404");
  {
    const res = await request("DELETE", "/api/todos/nonexistent-id-12345");
    assertEqual(res.status, 404, "status is 404 for unknown id");
  }
}

// ---- Entry point ----

let createdId = "";

const server = app.listen(TEST_PORT, async () => {
  try {
    await runTests();
  } catch (err) {
    console.error("\nUnexpected error during tests:", err);
    failed++;
  } finally {
    server.close(() => {
      console.log(`\nResults: ${passed} passed, ${failed} failed`);
      if (failed > 0) {
        process.exit(1);
      } else {
        console.log("All tests passed.");
        process.exit(0);
      }
    });
  }
});
