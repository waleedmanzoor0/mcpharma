# MC Pharma

Private MC Pharma workspace built with TanStack Start, React, TypeScript and Supabase.

## Independent deployment (Cloudflare Workers)

This project is deployed independently of Lovable. GitHub stores the source code and GitHub Actions builds and deploys the Worker to Cloudflare.

### GitHub Actions secrets

Add these repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token with permission to edit Workers scripts |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `VITE_SUPABASE_URL` | Supabase project URL used by the browser |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key used by the browser |

### Cloudflare Worker secrets

After the Worker has been created for the first time, set these as Worker secrets in **Cloudflare Dashboard → Workers & Pages → mcpharma → Settings → Variables and Secrets**:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SITE_PASSWORD`
- `SESSION_SECRET`

Use the matching Supabase project URL and publishable key. The service-role key, workspace password and session secret must remain server-side secrets and must never be prefixed with `VITE_`.

Generate a fresh, long random value for `SESSION_SECRET`. Choose a strong unique `SITE_PASSWORD`. Rotate any credentials that were previously committed to Git.

### Deploy

Push or merge changes to `main`. The workflow in `.github/workflows/deploy-cloudflare.yml` installs dependencies, builds the app, checks the Worker bundle, and deploys it to Cloudflare Workers. You can also run it manually from the Actions tab.

The initial address will be `https://mcpharma.<your-account>.workers.dev`. A custom domain can be connected later.

### Local development

1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Create a local `.env` file with the required local values. Never commit it.
4. Run `npm run dev`.

## Security

This is a private, single-owner workspace. Keep Supabase service-role credentials and workspace secrets in Cloudflare Worker secrets, not in client-side environment variables or Git.
