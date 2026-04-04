# Sales Dashboard (Backend + Login + Shared DB)

This app now has a real backend, login system, and shared SQLite database.

## Features

- Multi-user login with roles (`admin`, `staff`)
- Default admin account auto-created
- Customer master (name, address). Customer code is auto-generated internally.
- Vehicle master with unique vehicle number and customer link
- Sales entry with:
  - slip no (unique)
  - customer
  - vehicle
  - material
  - quantity
  - amount
  - GST
  - total auto-calculated as `amount + GST`
- Dashboard totals + recent sales
- Monthly report by month (`YYYY-MM`)
- Daily report by date (`YYYY-MM-DD`)
- Export to Excel and PDF

## Product List Included

- 1/4 Jalli
- 1/2 Jalli
- 3/4 Jalli
- 1 1/2 Jalli
- M Sand
- P Sand
- Dust
- Cool Dust

## Tech Stack

- Node.js + Express
- Google Sheets (online storage)
- Session auth (`express-session` + `connect-sqlite3`)
- Frontend: HTML/CSS/JS served from `/public`

## Project Structure

- `server.js` - API + auth + static hosting
- `src/sheetsStore.js` - Google Sheets data store
- `public/` - UI application
- `data/` - runtime sqlite files (ignored in git)

## Local Run

1. Install dependencies:
   - `npm install`
2. Set environment values:
   - `GOOGLE_SHEET_ID=your-google-sheet-id`
   - `GOOGLE_CLIENT_EMAIL=service-account-email`
   - `GOOGLE_PRIVATE_KEY=service-account-private-key`
   - `SESSION_SECRET=your-long-secret`
   - `ADMIN_PASSWORD=your-admin-password`
3. Start server:
   - `npm start`
4. Open:
   - `http://localhost:3000`

## Default Login

- Username: `admin`
- Password: `admin123` (or your `ADMIN_PASSWORD` env value)

After login, use dashboard "Create Login User (Admin)" to add staff users.

## Deployment (Option 2: Host Publicly on Render)

Use this flow for full backend hosting (GitHub Pages cannot host this backend).

1. Push this project to a GitHub repository.
2. Sign in to [Render](https://render.com/).
3. Click `New +` -> `Web Service`.
4. Connect your GitHub repo.
5. Configure:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
6. Add environment variables:
   - `SESSION_SECRET` = long random string
   - `ADMIN_PASSWORD` = your secure admin password
   - `NODE_ENV` = `production`
7. Add a persistent disk in Render:
   - Mount path: `/opt/render/project/src/data`
8. Deploy.
9. Open your Render URL and login using admin credentials.

## Notes

- Share your Google Sheet with your service account email as `Editor`.
- `GOOGLE_PRIVATE_KEY` should preserve line breaks (`\\n` format works).
