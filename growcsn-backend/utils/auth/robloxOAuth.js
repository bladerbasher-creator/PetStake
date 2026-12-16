const { createHash, randomBytes, timingSafeEqual } = require('crypto');

const createRobloxOAuthPkcePair = () => {
    const codeVerifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');

    return { codeVerifier, codeChallenge };
};

const createRobloxOAuthAuthorizationUrl = ({ clientId, redirectUri, state, codeChallenge }) => {
    const url = new URL('https://apis.roblox.com/oauth/v1/authorize');
    url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid profile',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256'
    }).toString();

    return url.toString();
};

const getCookieValue = (cookieHeader, name) => {
    if(typeof cookieHeader !== 'string') {
        return null;
    }

    const cookie = cookieHeader.split(';').map((value) => value.trim()).find((value) => value.startsWith(`${name}=`));
    return cookie === undefined ? null : cookie.slice(name.length + 1);
};

const robloxOAuthStateMatches = (providedState, storedState) => {
    if(typeof providedState !== 'string' || typeof storedState !== 'string' || providedState.length === 0) {
        return false;
    }

    const providedStateBuffer = Buffer.from(providedState);
    const storedStateBuffer = Buffer.from(storedState);
    if(providedStateBuffer.length !== storedStateBuffer.length) {
        return false;
    }

    return timingSafeEqual(providedStateBuffer, storedStateBuffer);
};

module.exports = {
    createRobloxOAuthPkcePair,
    createRobloxOAuthAuthorizationUrl,
    getCookieValue,
    robloxOAuthStateMatches
};
