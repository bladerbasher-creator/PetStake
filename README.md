# PetStake

## Roblox sign-in

Roblox sign-in uses OAuth; players do not need to put a verification code in their bio or share their Roblox password with the site.

To enable it in production:

1. Register an OAuth app in the Roblox Creator Dashboard with the redirect URI `https://petstake.org/auth/roblox/oauth/callback` and the `openid` and `profile` scopes.
2. In the Render settings for `growcsn-backend`, set `ROBLOX_OAUTH_CLIENT_ID` and `ROBLOX_OAUTH_CLIENT_SECRET` from that app. Keep the secret in Render; do not commit it.
3. Redeploy the backend after saving the environment variables.
