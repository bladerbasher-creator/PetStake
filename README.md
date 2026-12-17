# PetStake

## Roblox sign-in

PetStake verifies Roblox group membership through the public Roblox Groups API. The user submits a join request to group `35483516`, waits for it to be accepted, and PetStake checks public accepted membership every 5 seconds. Pending join requests are not detectable through this API-only flow.
