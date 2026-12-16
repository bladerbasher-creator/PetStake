const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const test = require('node:test');
const {
    createRobloxOAuthPkcePair,
    createRobloxOAuthAuthorizationUrl,
    getCookieValue,
    robloxOAuthStateMatches
} = require('../utils/auth/robloxOAuth');

test('creates a valid S256 PKCE pair', () => {
    const { codeVerifier, codeChallenge } = createRobloxOAuthPkcePair();

    assert.match(codeVerifier, /^[A-Za-z0-9_-]+$/);
    assert.equal(codeChallenge, createHash('sha256').update(codeVerifier).digest('base64url'));
});

test('builds a Roblox authorization URL with the required identity scope and PKCE parameters', () => {
    const url = new URL(createRobloxOAuthAuthorizationUrl({
        clientId: 'client-id',
        redirectUri: 'https://example.com/auth/roblox/oauth/callback',
        state: 'request-state',
        codeChallenge: 'challenge'
    }));

    assert.equal(url.origin, 'https://apis.roblox.com');
    assert.equal(url.pathname, '/oauth/v1/authorize');
    assert.equal(url.searchParams.get('scope'), 'openid profile');
    assert.equal(url.searchParams.get('redirect_uri'), 'https://example.com/auth/roblox/oauth/callback');
    assert.equal(url.searchParams.get('state'), 'request-state');
    assert.equal(url.searchParams.get('code_challenge'), 'challenge');
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
});

test('reads OAuth cookies and compares state values safely', () => {
    const cookieHeader = 'other=value; roblox_oauth_state=abc123; roblox_oauth_verifier=verifier';

    assert.equal(getCookieValue(cookieHeader, 'roblox_oauth_state'), 'abc123');
    assert.equal(getCookieValue(cookieHeader, 'missing'), null);
    assert.equal(robloxOAuthStateMatches('abc123', 'abc123'), true);
    assert.equal(robloxOAuthStateMatches('abc123', 'different'), false);
    assert.equal(robloxOAuthStateMatches(`${'a'.repeat(42)}é`, 'a'.repeat(43)), false);
    assert.equal(robloxOAuthStateMatches(null, 'abc123'), false);
});
