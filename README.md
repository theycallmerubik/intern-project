# Intern Project - RBAC Core (Phase T0)

Backend service for user, role, and permission management built with Node.js, Express, TypeScript, and SQL Server.

## Setup

1. Run the SQL script in `database.sql` on your SQL Server instance.
2. Create a `.env` file inside `Backend/`:

```env
PORT=5000
DB_SERVER=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=your_password
DB_NAME=InternProjectDB

```

3. Install dependencies and start the dev server:

```bash
cd Backend
npm install
npm run dev

```

## Endpoints

* `POST /api/auth/login` - Authenticate user and return roles & scopes
* `GET /api/users/:id/access` - Validate user status and return assigned roles & scopes
* `GET /api/users` - List all users
* `POST /api/users` - Create a new user (optional `role_id`)
* `GET /api/roles` - List all roles
* `POST /api/users/:id/roles` - Assign a role to a user