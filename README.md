# Eylexander's Portfolio

<div align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" alt="Next.js 16">
  <img src="https://img.shields.io/badge/Go-1.26-00ADD8?style=for-the-badge&logo=go" alt="Go 1.26">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/TailwindCSS-4-06B6D4?style=for-the-badge&logo=tailwindcss" alt="TailwindCSS 4">
  <img src="https://img.shields.io/badge/MongoDB-7-47A248?style=for-the-badge&logo=mongodb" alt="MongoDB 7">
  <img src="https://img.shields.io/badge/Docker-Enabled-2496ED?style=for-the-badge&logo=docker" alt="Docker">
</div>

The code behind [eylexander.fr](https://eylexander.fr), my portfolio and blog. The frontend is Next.js, the backend is a Go API, and everything is stored in MongoDB.

## What it does

- Shows my projects as Markdown articles, with KaTeX for the maths.
- Runs a flock of [boids](https://en.wikipedia.org/wiki/Boids) in the background. They stay still if your system asks for reduced motion.
- Comes in English and French. In the editor, I can have Ollama translate a text from one to the other.
- Has an admin panel where I write articles, edit the about page, manage uploads, read messages and export or restore backups. Unsaved article edits are kept in the browser.
- Has a contact form with a self-hosted ALTCHA captcha. New messages reach my devices through Gotify, and an email digest goes out twice a week if there's anything new.

## Stack

- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Zustand, next-intl
- Backend: Go 1.26, Gin, MongoDB, JWT logins
- Hosting: Docker Compose behind Nginx

## Run it locally

With Docker, from the root of the repo:

```bash
docker compose -f docker/docker-compose.yml up -d
```

The site is on `http://localhost:3000` and the API on `http://localhost:8000`. The development login is `admin` / `admin`.

### Without Docker

You need Node.js, Go 1.26 and a MongoDB instance on `localhost:27017`.

Create `backend/.env`:

```bash
# At least 32 characters, for example from: openssl rand -hex 32
JWT_SECRET=
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin
```

The backend won't start without `JWT_SECRET`. Set `MONGODB_URI` too if your database is somewhere else.

```bash
cd backend
go run src/cmd/main.go
```

Then, in another terminal:

```bash
cd frontend
npm ci
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env
npm run dev
```

## Deploy it

Copy the example settings and fill them in. Set `JWT_SECRET`, and change `ADMIN_PASSWORD` from its default.

```bash
cp docker/.env.prod.example docker/.env
docker compose -f docker/docker-compose.prod.yml up -d
```

This starts Nginx on port 80, the frontend, the API and MongoDB. On a public server, remove the `27017` port from the compose file first: the other containers don't need it to reach the database.

The images come from Docker Hub. GitHub Actions publishes new ones when a change to the frontend or backend lands on `main`. To build them yourself, run `./build.sh` first.

Server-rendered pages reach the API at `http://portfolio_backend:8000`. If you rename that container, set `API_INTERNAL_URL` on the frontend and update `docker/nginx.conf`.

## License

[Eclipse Public License 2.0](LICENSE)
