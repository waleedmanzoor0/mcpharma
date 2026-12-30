# MC Pharma

Private MC Pharma workspace built with TanStack Start, React, TypeScript, Tailwind CSS and Supabase.

## Independent deployment on Vercel

This application runs independently of Lovable. GitHub is the source repository, Vercel hosts the full-stack application, and Supabase provides its backend services.

### Deploy with Vercel

1. Sign in to [Vercel](https://vercel.com/).
2. Select **Add New → Project** and import `waleedmanzoor0/mcpharma` from GitHub.
3. Set the Framework Preset to **TanStack Start** if Vercel does not detect it automatically.
4. Use the repository root as the Root Directory.
5. Add the environment variables listed below to Development, Preview and Production as appropriate.
6. Deploy. Vercel will provide a `.vercel.app` URL.
7. Once the first deployment works, set the production branch to `main`. Every push to `main` then deploys production, while pull requests receive preview deployments.

### Environment variables

Add these in **Vercel → Project → Settings → Environment Variables**.

| Variable | Where it is used |
| --- | --- |
| `VITE_SUPABASE_URL` | Browser-side Supabase URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser-side Supabase publishable key |
| `SUPABASE_URL` | Server-side Supabase URL |
| `SUPABASE_PUBLISHABLE_KEY` | Server-side Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only privileged Supabase access |
| `SITE_PASSWORD` | Private workspace password |
| `SESSION_SECRET` | Server-side session encryption secret |

Use values from the same Supabase project for the URL and publishable key. Keep `SUPABASE_SERVICE_ROLE_KEY`, `SITE_PASSWORD` and `SESSION_SECRET` server-only; never prefix them with `VITE_`. Generate a fresh, long random `SESSION_SECRET` and use a strong, unique workspace password.

After adding or changing environment variables, redeploy the project.

### Local development

1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Create a local `.env` file with the variables above. Never commit it.
4. Run `npm run dev`.

## Security

This is a private, single-owner workspace. Server-side Supabase service-role access and workspace session secrets must remain on the server. Rotate any credentials that were previously committed to Git history; deleting `.env` from the current branch does not remove earlier copies from Git history.
