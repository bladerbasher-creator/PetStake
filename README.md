# PetStake

## Roblox sign-in

PetStake’s Roblox group verification is request-only. The user submits a join request to Roblox group `35483516`; a bot detects the request and calls PetStake’s private bot callback **without accepting the request**. PetStake checks for the callback every 5 seconds and signs in when it is detected.

Set `ROBLOX_GROUP_VERIFY_SECRET` in the backend environment to the same secret used by the bot. The bot callback is `POST /auth/roblox/verify-group/request-detected` with header `x-group-verification-secret`, JSON `groupId: "35483516"` and `robloxId`, and must not accept the join request. Do not use a Roblox Open Cloud API key for this callback flow; pending join-request Open Cloud access uses a separate OAuth authorization method.
