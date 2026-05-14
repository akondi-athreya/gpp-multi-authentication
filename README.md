# Multi-Provider Authentication Service

Production-oriented REST authentication service with local email/password auth, Google and GitHub OAuth 2.0, JWT access/refresh tokens, role-based access control, PostgreSQL, Redis, Prisma, and Docker Compose.

## Overview

This service provides a complete authentication layer for multi-role applications. It supports:

- Local sign-up and sign-in with hashed passwords
- OAuth sign-in with Google and GitHub
- JWT-based authorization with access and refresh tokens
- User profile retrieval and update endpoints
- Admin-only user listing
- Auth request throttling to reduce brute-force attempts
- PostgreSQL-backed persistence with Prisma ORM
- Redis service wiring for the platform stack

The repository is structured to run locally with Docker Compose or directly with Node.js tooling for development.

## Architecture

- **API layer:** Express 5 application written in TypeScript
- **Auth layer:** Passport strategies for Google and GitHub, plus local bcrypt-based auth
- **Authorization:** JWT access tokens protect API routes
- **Persistence:** Prisma ORM with PostgreSQL
- **Infrastructure:** Docker Compose for app, PostgreSQL, and Redis
- **Operational controls:** Rate limiting, health endpoint, and seeded test accounts

## Feature Set

- Local registration and login
- Google OAuth initiation and callback
- GitHub OAuth initiation and callback
- JWT access and refresh token issuance
- Refresh token exchange endpoint
- Authenticated user profile endpoints
- Admin-only list users endpoint
- Auth rate limiting
- Prisma schema mapped to the PRD table naming convention
- Seed data for evaluation and smoke testing

## Repository Layout

```text
src/
	config/          # Database and Redis wiring
	middleware/      # Auth, rate limit, and error handling
	routes/          # Auth and user API routes
	strategies/      # Passport OAuth strategies
	utils/           # JWT helpers and shared utilities
prisma/            # Schema and migrations
seeds/             # Initial SQL seed scripts
docker-compose.yml  # App, PostgreSQL, Redis stack
Dockerfile          # Container build for the API
```

## Requirements

- Node.js 20+
- npm 10+
- Docker and Docker Compose
- PostgreSQL 13+ if running without Docker

## Configuration

Create a local `.env` file from the example template:

```bash
cp .env.example .env
```

Key environment variables:

- `API_PORT`: API port exposed by the app
- `DATABASE_URL`: PostgreSQL connection string used by Prisma and the API
- `REDIS_URL`: Redis connection string
- `JWT_SECRET`: signing secret for access tokens
- `JWT_REFRESH_SECRET`: signing secret for refresh tokens
- `JWT_EXPIRATION`: access token lifetime
- `JWT_REFRESH_EXPIRATION`: refresh token lifetime
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: Google OAuth credentials
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`: GitHub OAuth credentials
- `SESSION_SECRET`: session middleware secret

For Docker Compose, the repository already includes a working local `.env` configuration for the containerized stack.

## Local Development

Install dependencies:

```bash
npm install
```

Generate Prisma client:

```bash
npx prisma generate
```

Apply migrations:

```bash
npx prisma migrate deploy
```

Start the API in development mode:

```bash
npm run dev
```

## Dockerized Run

Start the full stack:

```bash
docker-compose up --build
```

The stack includes:

- API service
- PostgreSQL database
- Redis cache service

## Database Migrations

The repository includes an initial Prisma migration and an additional in-place rename migration for PRD-aligned table names.

Useful commands:

```bash
npx prisma migrate deploy
npx prisma generate
npx prisma migrate dev --name your_change
```

If you already have a database using legacy table names, apply the rename migration in `prisma/migrations/20260514121000_rename_tables/migration.sql` before reseeding.

## API Endpoints

### Authentication Endpoints

#### `POST /api/auth/register`

Register a new local user and create the appropriate profile record based on the role.

**Request Body**

```json
{
  "name": "string (required, 1+ characters)",
  "email": "string (required, valid email format)",
  "password": "string (required, minimum 8 characters)"
}
```

**Success Response (201 Created)**

```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "role": "user"
}
```

**Error Responses**

- `400 Bad Request`: Invalid input (missing fields, short password, invalid email)
  ```json
  {
    "success": false,
    "message": "Invalid request body"
  }
  ```

- `409 Conflict`: User already exists
  ```json
  {
    "success": false,
    "message": "User already exists"
  }
  ```

**Rate Limiting**: 10 failed attempts per 60 seconds per IP

---

#### `POST /api/auth/login`

Authenticate a local user with email and password, returning access and refresh tokens.

**Request Body**

```json
{
  "email": "string (required)",
  "password": "string (required)"
}
```

**Success Response (200 OK)**

```json
{
  "accessToken": "string (JWT, expires in 15 minutes)",
  "refreshToken": "string (JWT, expires in 7 days)"
}
```

**Error Responses**

- `400 Bad Request`: Missing email or password
  ```json
  {
    "success": false,
    "message": "Invalid request body"
  }
  ```

- `401 Unauthorized`: Invalid credentials
  ```json
  {
    "success": false,
    "message": "Invalid credentials"
  }
  ```

**Rate Limiting**: 10 failed attempts per 60 seconds per IP

---

#### `GET /api/auth/google`

Initiate Google OAuth 2.0 flow. Redirects to Google's login page.

**Query Parameters**: None  
**Request Body**: None  
**Response**: Redirects to Google OAuth provider

---

#### `GET /api/auth/google/callback`

Google OAuth callback handler. Called after user authenticates with Google.

**Query Parameters**: 
- `code` (provided by Google)
- `state` (provided by Google)

**Success Response (200 OK)**

```json
{
  "accessToken": "string (JWT, expires in 15 minutes)",
  "refreshToken": "string (JWT, expires in 7 days)"
}
```

**Error Response**

- `401 Unauthorized`: OAuth authentication failed
  ```json
  {
    "success": false,
    "message": "Authentication failed"
  }
  ```

---

#### `GET /api/auth/github`

Initiate GitHub OAuth 2.0 flow. Redirects to GitHub's login page.

**Query Parameters**: None  
**Request Body**: None  
**Response**: Redirects to GitHub OAuth provider

---

#### `GET /api/auth/github/callback`

GitHub OAuth callback handler. Called after user authenticates with GitHub.

**Query Parameters**:
- `code` (provided by GitHub)
- `state` (provided by GitHub)

**Success Response (200 OK)**

```json
{
  "accessToken": "string (JWT, expires in 15 minutes)",
  "refreshToken": "string (JWT, expires in 7 days)"
}
```

**Error Response**

- `401 Unauthorized`: OAuth authentication failed
  ```json
  {
    "success": false,
    "message": "Authentication failed"
  }
  ```

---

#### `POST /api/auth/refresh`

Exchange a refresh token for a new access token.

**Request Body**

```json
{
  "refreshToken": "string (required, valid JWT refresh token)"
}
```

**Success Response (200 OK)**

```json
{
  "accessToken": "string (JWT, expires in 15 minutes)"
}
```

**Error Responses**

- `401 Unauthorized`: Missing or invalid refresh token
  ```json
  {
    "success": false,
    "message": "Refresh token is required"
  }
  ```

- `401 Unauthorized`: Refresh token expired or invalid
  ```json
  {
    "success": false,
    "message": "Invalid or expired refresh token"
  }
  ```

---

#### `POST /api/auth/logout`

Clear the client-side auth state. Server-side, this endpoint is stateless.

**Request Body**: None  
**Success Response (200 OK)**

```json
{
  "success": true,
  "message": "Logged out"
}
```

---

### User Endpoints

#### `GET /api/users/me`

Retrieve the authenticated user's profile information.

**Authentication**: Required (Bearer token in `Authorization` header)

**Request Body**: None

**Success Response (200 OK)**

```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john@example.com",
  "role": "user"
}
```

**Error Responses**

- `401 Unauthorized`: Missing or invalid access token
  ```json
  {
    "success": false,
    "message": "Unauthorized"
  }
  ```

- `404 Not Found`: User not found
  ```json
  {
    "success": false,
    "message": "User not found"
  }
  ```

---

#### `PATCH /api/users/me`

Update the authenticated user's profile information (name).

**Authentication**: Required (Bearer token in `Authorization` header)

**Request Body**

```json
{
  "name": "string (required, non-empty)"
}
```

**Success Response (200 OK)**

```json
{
  "id": "uuid",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "role": "user"
}
```

**Error Responses**

- `400 Bad Request`: Invalid name
  ```json
  {
    "success": false,
    "message": "Invalid name"
  }
  ```

- `401 Unauthorized`: Missing or invalid access token

- `404 Not Found`: User not found
  ```json
  {
    "success": false,
    "message": "User not found"
  }
  ```

---

#### `GET /api/users`

List all users in the system. **Admin-only endpoint.**

**Authentication**: Required (Bearer token in `Authorization` header)  
**Authorization**: User role must be `admin`

**Request Body**: None

**Success Response (200 OK)**

```json
[
  {
    "id": "uuid",
    "name": "Admin User",
    "email": "admin@example.com",
    "role": "admin"
  },
  {
    "id": "uuid",
    "name": "Regular User",
    "email": "user@example.com",
    "role": "user"
  }
]
```

**Error Responses**

- `401 Unauthorized`: Missing or invalid access token

- `403 Forbidden`: User is not an admin
  ```json
  {
    "success": false,
    "message": "Forbidden"
  }
  ```

---

### Health Endpoint

#### `GET /health`

Basic service health check. No authentication required.

**Request Body**: None

**Success Response (200 OK)**

```json
{
  "success": true
}
```

## Auth Flow

### Local Auth

1. Client submits email, password, role, and profile details to `POST /api/auth/register`.
2. Password is hashed with bcrypt before storage.
3. Client signs in through `POST /api/auth/login`.
4. API returns access and refresh tokens.
5. Client uses the access token in `Authorization: Bearer <token>` headers.

### OAuth Auth

1. Client opens the provider initiation endpoint.
2. Provider authenticates the user.
3. Callback handler creates or updates the internal user record.
4. API returns JWT tokens after provider sign-in completes.

### Token Refresh

1. Client posts the refresh token to `POST /api/auth/refresh`.
2. API validates the refresh token.
3. API issues a new access token.

## Seeded Test Accounts

These accounts are seeded for smoke testing and evaluation:

- `admin@example.com` / `AdminPassword123!`
- `user@example.com` / `UserPassword123!`

## Security Notes

- Passwords are stored hashed, not in plain text.
- Auth endpoints are rate-limited.
- Protected routes require a valid JWT access token.
- Admin-only endpoints enforce role checks server-side.
- OAuth credentials should be supplied from a secure environment store in real deployments.

## Operations Notes

- The app exposes a health endpoint at `GET /health`.
- The Dockerized stack is intended for local development and evaluation.
- If you change Prisma schema definitions, regenerate the client before restarting the app.
- If you modify the database model names or table mappings, review the rename migration before applying it to an existing database.

## Troubleshooting

- If the app fails to start, confirm your `.env` file exists and contains valid values.
- If Prisma cannot reach the database, confirm `DATABASE_URL` points to the container hostname when using Docker.
- If OAuth login fails, verify the provider callback URLs and client credentials in your OAuth app settings.
- If tokens are rejected, confirm the JWT secrets are consistent between the API and your client/session.

## Verification

To validate the current stack locally:

```bash
docker-compose up -d --build
curl http://localhost:8080/health
```

Expected result:

```json
{"success":true}
```

## Test Data

Seed data is loaded from `seeds/001_init.sql` when the database initializes in Docker.

## License

No explicit license has been provided for this workspace.
