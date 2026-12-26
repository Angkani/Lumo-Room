# Lumo Room website

A fast static website (Home, Rental, Catalog, Films, Behind the Lens) plus a private **admin page** for the team and a few
small server handlers. It deploys on **Vercel** from **GitHub**. Google Drive stores the photos. **MongoDB Atlas** stores the
project records, films, brands, the crew page, rental gear, team accounts and the activity log (text and links only, no photos).

> **Keep the GitHub repository PRIVATE.** The site hides things from visitors, not from people who can open your repo.

## Read these

| File | For | What is inside |
|---|---|---|
| **README-SETUP.md** | whoever sets it up (once) | Vercel + MongoDB Atlas + environment variables + the first owner, a test checklist, and fixes |
| **README-HOW-IT-WORKS.md** | the whole team | How to add a project, choose photos from Drive, "Recent" and "Highlight", publishing, the team page, security in plain words |
| `.env.example` | whoever sets it up | Every setting name, with notes |

## Folder map

```
src/
  content/        site.js (logo, contacts, fonts...), gear.js (rental), team.js (Behind the Lens),
                  projects.js (starting import / fallback only. Use /admin for projects)
  styles/         01-tweaks.css = EASY TWEAKS (sizes, weights, colours, camera feel); the rest is design
  engine/         the code that runs the public site (13 small files)
  desk/           the Desk: receipts, quotations, invoices, payments, inventory (pieces: app.js, store.js = saving, boot.js, print.js, *.css)
  admin/          the admin page (sign-in, Home, projects, films, brands, Behind the Lens, rental gear, team, activity, site settings) + pv.* (the sandboxed gallery/logo preview frame, served at /pv)
  scripts/boot.js theme + fonts start-up
  index.html      the public page template
static/           copied as-is: icons/, 404.html, favicon, fonts
api/
  admin.js        the ADMIN door (POST /api/admin). Everything goes through its checks
  cron.js         optional daily check that refreshes the Recent bar
  desk.js         the DESK page handler (/desk, /desk/print, /desk/report): sends the back-office app only to a signed-in owner or an editor with Desk access, 'Not found' to everybody else
  m.js            the PICTURE handler (/m/<code> -> the real picture from Drive; cuts out a crop with `sharp` when the code carries one)
  inquiry.js      the INQUIRY handler (Inquire form -> your Google Form)
  _desk/          the built Desk (made by `npm run build` from src/desk/; not public, served only by desk.js)
  _lib/           shared code (passwords, 2-step, sessions, validation, database, catalog rules; home-ops.js = the Home page's one read, desk-access.js = who may use the Desk)
build.mjs         builds dist/: minify, scramble Drive IDs, read projects from Atlas, build /admin, leak check
dev-server.mjs    `npm run dev`: runs the site + handlers on your computer
vercel.json       headers (strict policy for /admin, a separate small one for /pv), caching, routes, the daily check
```

## Quick start on your own computer (optional)

```
npm install
copy .env.example to .env   and fill the values (at least MEDIA_SECRET)
npm run dev                 ->  http://localhost:3000        (admin: /admin)
```

Without `MONGODB_URI` the site uses `src/content/projects.js` and the admin says "Almost there". With it, the projects
come from the database.

## Good to know

* Vercel's free **Hobby** plan is for personal, non-commercial use and allows 12 functions (this uses 6). A studio with
  paying clients should use **Pro**.
* Never commit `.env`. Never change `ADMIN_SECRET` once people have accounts (README-SETUP, section 1).
