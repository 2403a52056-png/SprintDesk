# SprintDesk Deployment Guide (MongoDB Atlas + Render + Vercel)

Follow these step-by-step instructions to deploy SprintDesk cleanly to production without exposing secrets.

---

## Step 1: Provision MongoDB Atlas (Database)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free M0 cluster.
2. Under **Database Access**, create a database user with **Read and write to any database** permissions and save the username and password.
3. Under **Network Access**, allow access from your Render backend (or `0.0.0.0/0` during initial evaluation).
4. Click **Connect -> Drivers** and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/sprintdesk?retryWrites=true&w=majority
   ```

---

## Step 2: Deploy Backend API on Render

1. Push your `sprintdesk-mern-project-management` repository to GitHub (verify `.env` is NOT committed).
2. In [Render](https://render.com), click **New + -> Web Service** and connect your GitHub repository.
3. Configure the Render service:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add Environment Variables in Render (**Environment** tab):
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = `<your MongoDB Atlas connection string>`
   - `JWT_SECRET` = `<generate a 64-character random hex string>`
   - `CLIENT_URL` = `https://<your-vercel-domain>.vercel.app`
5. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `databaseMode: "atlas"`.

---

## Step 3: Deploy Frontend on Vercel

1. In [Vercel](https://vercel.com), click **Add New -> Project** and import your GitHub repository.
2. Configure Build Settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable in Vercel (**Settings -> Environment Variables**):
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api`
   - *(Never put `MONGODB_URI` or `JWT_SECRET` in Vercel frontend env vars!)*
4. Add a `vercel.json` at repo root if needed for SPA client-side routing fallback:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
5. Deploy and copy your Vercel production URL back into Render's `CLIENT_URL` environment variable, then redeploy Render if changed.

---

## Step 4: Post-Deployment Verification Checklist

- [ ] Open your Vercel URL and register the first Admin account.
- [ ] Verify the user document appears in MongoDB Atlas `users` collection.
- [ ] Create a project, add a task, move it on Kanban, report a bug, and post a comment.
- [ ] Refresh the browser to confirm data persists in MongoDB Atlas.
- [ ] Test invalid login and verify clean error message with no stack trace leakage.
