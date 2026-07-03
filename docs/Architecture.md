# VulnBank Architecture

This document provides an overview of the system architecture for **VulnBank**, an educational web application built for web application security exercises.

## Technology Stack

- **Runtime**: Node.js
- **Server Framework**: Express.js
- **View Engine**: EJS (Embedded JavaScript)
- **Database**: SQLite3
- **Session Management**: express-session (cookie-based sessions)
- **Styling**: Modern Vanilla CSS with variables and glassmorphism

## Folder Directory Structure

```
VulnBank-AppSec/
├── app/
│   ├── controllers/      # Handles business logic requests and responses
│   ├── database/         # SQLite initialization and active connection logic
│   ├── middleware/       # Custom request processing (auth checks, rate limiting, etc.)
│   ├── models/           # Database schema representations and queries
│   ├── public/           # Client-side static resources (CSS, JS, images)
│   ├── routes/           # Mappings of URI endpoints to Controller actions
│   ├── uploads/          # Temporary/permanent storage directory for file upload features
│   └── views/            # EJS page templates and partials
├── docs/                 # Documentation (Architecture, Threat Model, Security Reports)
├── LICENSE               # MIT License
├── package.json          # Dependency definition
└── server.js             # Core entry point (server configure and launch)
```

## Architectural Flow

1. **Request Intake**: Incoming HTTP requests land on `server.js`.
2. **Routing**: Matches the request pattern in `app/routes/` and routes through any necessary `app/middleware/`.
3. **Execution**: The associated controller in `app/controllers/` is triggered.
4. **Data Operations**: The controller interacts with models in `app/models/` to execute SQLite operations configured in `app/database/db.js`.
5. **Response Render**: The controller retrieves relevant view templates in `app/views/` (populated with data) and sends the rendered HTML to the user.
