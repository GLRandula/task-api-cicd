const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createServer } = require("../src/server");

const server = createServer();
let baseUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("supports creating, listing, replacing, and deleting tasks", async () => {
  const createdResponse = await fetch(`${baseUrl}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Learn Docker" })
  });
  assert.equal(createdResponse.status, 201);
  const createdTask = await createdResponse.json();
  assert.deepEqual(createdTask, { id: 1, title: "Learn Docker", completed: false });

  const listResponse = await fetch(`${baseUrl}/api/tasks`);
  assert.deepEqual(await listResponse.json(), [createdTask]);

  const updateResponse = await fetch(`${baseUrl}/api/tasks/1`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Build API", completed: true })
  });
  assert.equal(updateResponse.status, 200);
  assert.deepEqual(await updateResponse.json(), { id: 1, title: "Build API", completed: true });

  const deleteResponse = await fetch(`${baseUrl}/api/tasks/1`, { method: "DELETE" });
  assert.equal(deleteResponse.status, 204);
  assert.deepEqual(await (await fetch(`${baseUrl}/api/tasks`)).json(), []);
});

test("returns clear client errors for invalid input and missing tasks", async () => {
  const invalidResponse = await fetch(`${baseUrl}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "   " })
  });
  assert.equal(invalidResponse.status, 400);

  const missingResponse = await fetch(`${baseUrl}/api/tasks/999`);
  assert.equal(missingResponse.status, 404);
  assert.deepEqual(await missingResponse.json(), { error: "Task not found" });
});

test("exposes a health endpoint", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});
