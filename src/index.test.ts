import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "./app.js";
import { resetStore } from "./store.js";

let server: http.Server;
let baseUrl: string;

before(() => {
  return new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as { port: number };
      baseUrl = `http://localhost:${addr.port}/api/todos`;
      resolve();
    });
  });
});

after(() => {
  return new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

beforeEach(() => {
  resetStore();
});

async function request(
  method: string,
  path: string,
  body?: unknown
): Promise<{ status: number; body: unknown }> {
  const url = path === "/" ? baseUrl : `${baseUrl}${path}`;
  const opts: RequestInit = { method, headers: { "Content-Type": "application/json" } };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = text;
  }
  return { status: res.status, body: parsed };
}

describe("POST /api/todos", () => {
  it("creates a todo with valid title", async () => {
    const { status, body } = await request("POST", "/", { title: "Buy milk" });
    assert.equal(status, 201);
    const todo = body as Record<string, unknown>;
    assert.equal(todo.title, "Buy milk");
    assert.equal(todo.completed, false);
    assert.ok(todo.id);
    assert.ok(todo.created_at);
  });

  it("returns 400 when title is missing", async () => {
    const { status } = await request("POST", "/", {});
    assert.equal(status, 400);
  });

  it("returns 400 when title is empty string", async () => {
    const { status } = await request("POST", "/", { title: "" });
    assert.equal(status, 400);
  });

  it("returns 400 when title is whitespace only", async () => {
    const { status } = await request("POST", "/", { title: "   " });
    assert.equal(status, 400);
  });
});

describe("GET /api/todos", () => {
  it("returns empty array when no todos", async () => {
    const { status, body } = await request("GET", "/");
    assert.equal(status, 200);
    assert.deepEqual(body, []);
  });

  it("returns all created todos", async () => {
    await request("POST", "/", { title: "First" });
    await request("POST", "/", { title: "Second" });
    const { status, body } = await request("GET", "/");
    assert.equal(status, 200);
    assert.equal((body as unknown[]).length, 2);
  });
});

describe("GET /api/todos/:id", () => {
  it("returns a todo by id", async () => {
    const { body: created } = await request("POST", "/", { title: "Test" });
    const id = (created as Record<string, unknown>).id;
    const { status, body } = await request("GET", `/${id}`);
    assert.equal(status, 200);
    assert.equal((body as Record<string, unknown>).title, "Test");
  });

  it("returns 404 for unknown id", async () => {
    const { status } = await request("GET", "/9999");
    assert.equal(status, 404);
  });
});

describe("PATCH /api/todos/:id", () => {
  it("updates title", async () => {
    const { body: created } = await request("POST", "/", { title: "Old" });
    const id = (created as Record<string, unknown>).id;
    const { status, body } = await request("PATCH", `/${id}`, { title: "New" });
    assert.equal(status, 200);
    assert.equal((body as Record<string, unknown>).title, "New");
  });

  it("updates completed", async () => {
    const { body: created } = await request("POST", "/", { title: "Task" });
    const id = (created as Record<string, unknown>).id;
    const { status, body } = await request("PATCH", `/${id}`, { completed: true });
    assert.equal(status, 200);
    assert.equal((body as Record<string, unknown>).completed, true);
  });

  it("returns 404 for unknown id", async () => {
    const { status } = await request("PATCH", "/9999", { title: "X" });
    assert.equal(status, 404);
  });

  it("returns 400 for invalid completed type", async () => {
    const { body: created } = await request("POST", "/", { title: "Task" });
    const id = (created as Record<string, unknown>).id;
    const { status } = await request("PATCH", `/${id}`, { completed: "yes" });
    assert.equal(status, 400);
  });
});

describe("DELETE /api/todos/:id", () => {
  it("deletes a todo and returns 204", async () => {
    const { body: created } = await request("POST", "/", { title: "Delete me" });
    const id = (created as Record<string, unknown>).id;
    const { status } = await request("DELETE", `/${id}`);
    assert.equal(status, 204);
  });

  it("returns 404 after deletion", async () => {
    const { body: created } = await request("POST", "/", { title: "Delete me" });
    const id = (created as Record<string, unknown>).id;
    await request("DELETE", `/${id}`);
    const { status } = await request("GET", `/${id}`);
    assert.equal(status, 404);
  });

  it("returns 404 for unknown id", async () => {
    const { status } = await request("DELETE", "/9999");
    assert.equal(status, 404);
  });
});
