const assert = require('node:assert/strict');
const test = require('node:test');
const isRobloxVerificationTokenActive = require('../utils/auth/robloxVerificationToken');

test('keeps a verification code active for retries within 15 minutes', () => {
    const now = Date.parse('2026-03-01T12:00:00.000Z');
    const token = {
        token: 'PetStake | amber anchor apple',
        createdAt: new Date(now - 10 * 60 * 1000)
    };

    assert.equal(isRobloxVerificationTokenActive(token, now), true);
});

test('expires verification codes after 15 minutes or when their timestamp is invalid', () => {
    const now = Date.parse('2026-03-01T12:00:00.000Z');

    assert.equal(isRobloxVerificationTokenActive({
        token: 'PetStake | amber anchor apple',
        createdAt: new Date(now - 15 * 60 * 1000)
    }, now), false);
    assert.equal(isRobloxVerificationTokenActive({
        token: 'PetStake | amber anchor apple',
        createdAt: 'invalid'
    }, now), false);
});
