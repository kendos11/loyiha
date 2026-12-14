# SecureAuth Web — C++ / Crow / PostgreSQL

## GitHub Pages (frontend)
This repository includes a ready-to-display authentication interface at the repository root: `index.html`, `style.css`, and `app.js`.

For a repository named `loyiha`, enable **Settings → Pages → Deploy from a branch → main → / (root)**. The public page will show the Login / Register / Forgot Password interface.

The frontend currently displays the forms, but API requests will not work until the C++ backend is deployed. After deploying the backend, set `API_BASE` in `app.js` to its HTTPS URL and push the change.

## Backend deployment
The `src/`, `sql/`, `Dockerfile`, and `render.yaml` files are the backend starter. Configure `DATABASE_URL` as a secret environment variable in the hosting dashboard. Never commit database passwords or real user data.

## API
- `GET /api/health`
- `POST /api/register` — `{ "username", "password", "secret_code" }`
- `POST /api/login` — `{ "username", "password" }`
- `POST /api/password/reset` — `{ "username", "secret_code", "new_password" }`

## Important
This starter has not been verified with a production deployment. Login/session management, rate limiting, HTTPS configuration, CORS allowlisting, password reset recovery policy, and security review are still required before real users rely on it.

The original console C++ source files are preserved in `legacy/`.
