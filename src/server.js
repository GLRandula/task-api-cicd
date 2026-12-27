const http = require("node:http");

const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY_BYTES = 1024 * 1024;

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}

async function readJsonBody(request) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      const error = new Error("Request body is too large");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  if (totalBytes === 0) {
    const error = new Error("Request body must be valid JSON");
    error.statusCode = 400;
    throw error;
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must be valid JSON");
    error.statusCode = 400;
    throw error;
  }
}

function isTaskInput(task, isUpdate = false) {
  if (task === null || typeof task !== "object" || Array.isArray(task)) {
    return false;
  }
  if (typeof task.title !== "string" || task.title.trim().length === 0) {
    return false;
  }
  return isUpdate
    ? typeof task.completed === "boolean"
    : task.completed === undefined || typeof task.completed === "boolean";
}

function createServer() {
  const tasks = [];
  let nextId = 1;

  return http.createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    const taskMatch = url.pathname.match(/^\/api\/tasks(?:\/(\d+))?$/);

    if (request.method === "GET" && url.pathname === "/health") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    if (!taskMatch) {
      sendJson(response, 404, { error: "Route not found" });
      return;
    }

    const taskId = taskMatch[1] === undefined ? null : Number(taskMatch[1]);
    const taskIndex = taskId === null ? -1 : tasks.findIndex((task) => task.id === taskId);

    if (request.method === "GET" && taskId === null) {
      sendJson(response, 200, tasks);
      return;
    }

    if (request.method === "GET" && taskId !== null) {
      if (taskIndex === -1) {
        sendJson(response, 404, { error: "Task not found" });
        return;
      }
      sendJson(response, 200, tasks[taskIndex]);
      return;
    }

    if (request.method === "POST" && taskId === null) {
      try {
        const input = await readJsonBody(request);
        if (!isTaskInput(input)) {
          sendJson(response, 400, { error: "A non-empty title and optional boolean completed field are required" });
          return;
        }
        const task = {
          id: nextId++,
          title: input.title.trim(),
          completed: input.completed ?? false
        };
        tasks.push(task);
        sendJson(response, 201, task);
      } catch (error) {
        sendJson(response, error.statusCode || 400, { error: error.message });
      }
      return;
    }

    if (request.method === "PUT" && taskId !== null) {
      if (taskIndex === -1) {
        sendJson(response, 404, { error: "Task not found" });
        return;
      }
      try {
        const input = await readJsonBody(request);
        if (!isTaskInput(input, true)) {
          sendJson(response, 400, { error: "A non-empty title and boolean completed field are required" });
          return;
        }
        tasks[taskIndex] = {
          id: taskId,
          title: input.title.trim(),
          completed: input.completed
        };
        sendJson(response, 200, tasks[taskIndex]);
      } catch (error) {
        sendJson(response, error.statusCode || 400, { error: error.message });
      }
      return;
    }

    if (request.method === "DELETE" && taskId !== null) {
      if (taskIndex === -1) {
        sendJson(response, 404, { error: "Task not found" });
        return;
      }
      tasks.splice(taskIndex, 1);
      response.writeHead(204);
      response.end();
      return;
    }

    sendJson(response, 405, { error: "Method not allowed" });
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`Task API listening on http://localhost:${PORT}`);
  });
}

module.exports = { createServer };
