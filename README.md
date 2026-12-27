# Task REST API

A small Node.js REST API for managing in-memory tasks. It uses only Node.js built-in modules.

## Requirements

- Node.js 18 or newer

## Run

```powershell
npm start
```

The API listens on port `3000` by default. Set the `PORT` environment variable to use another port.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Check API status |
| `GET` | `/api/tasks` | List tasks |
| `GET` | `/api/tasks/:id` | Get a task |
| `POST` | `/api/tasks` | Create a task |
| `PUT` | `/api/tasks/:id` | Replace a task |
| `DELETE` | `/api/tasks/:id` | Delete a task |

Create a task with JSON such as `{"title":"Learn Docker"}`. Updates require both a non-empty `title` and a boolean `completed` value. Data is kept in memory and resets when the server restarts.

Run the tests with:

```powershell
npm test
```
