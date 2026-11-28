# NEXORA authentication setup

The sign-in UI is connected to Supabase Auth. Social providers remain inactive until their credentials are configured in the Supabase project.

## Supabase project callback

Project URL: `https://trpmstdyoflnnbfxqtjd.supabase.co`

Use this exact OAuth callback URL in each provider's developer console:

`https://trpmstdyoflnnbfxqtjd.supabase.co/auth/v1/callback`

## Supabase Dashboard

Open Authentication → URL Configuration:
- Set Site URL to the deployed NEXORA origin.
- Add the deployed origin plus `/workspace` and `/reset-password` to Redirect URLs.
- Keep local development URLs only for development.

Open Authentication → Sign In / Providers and enable:
- Google: add the Google OAuth client ID and client secret.
- Azure (Microsoft): enable Azure, add the Microsoft application client ID and secret, and retain the `email` scope.
- Apple: enable Apple and enter the Sign in with Apple service ID, team ID, key ID, and private key as required by Supabase.

For each provider's developer console, register the Supabase callback URL above as an authorized redirect URI / return URL. Provider-specific verification and domain requirements still apply.

## Email and password

Enable Email provider in Supabase Auth. Choose whether email confirmation is required and configure SMTP before production use. Password recovery redirects to `/reset-password`.

## Production verification checklist

1. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the hosting environment.
2. Confirm the deployed domain in Supabase Site URL and Redirect URLs.
3. Test Google, Microsoft, and Apple sign-in on the deployed domain.
4. Test email sign-up, confirmation, password sign-in, sign-out, and password recovery.
5. Confirm a user cannot access admin data unless the server-side admin allowlist authorizes the account.

Never put provider client secrets or the Supabase service-role key in `NEXT_PUBLIC_*` variables or browser code.
