const ROBLOX_VERIFICATION_TOKEN_TTL_MS = 15 * 60 * 1000;

const isRobloxVerificationTokenActive = (token, now = Date.now()) => {
    if(token === null || typeof token !== 'object' || typeof token.token !== 'string' || token.token.length === 0) {
        return false;
    }

    const createdAt = new Date(token.createdAt).getTime();
    const age = now - createdAt;
    return Number.isFinite(createdAt) && age >= 0 && age < ROBLOX_VERIFICATION_TOKEN_TTL_MS;
};

module.exports = isRobloxVerificationTokenActive;
