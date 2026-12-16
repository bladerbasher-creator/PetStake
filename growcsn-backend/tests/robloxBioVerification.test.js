const assert = require('node:assert/strict');
const test = require('node:test');
const robloxBioContainsCode = require('../utils/auth/robloxBioVerification');

test('matches codes when Roblox changes punctuation, casing, or spacing', () => {
    const code = 'PetStake | amber anchor apple';
    const bio = 'My bio: PETSTAKE\u00a0amber\u200banchor-apple!';

    assert.equal(robloxBioContainsCode(bio, code), true);
});

test('matches the complete code within additional bio text', () => {
    const code = 'PetStake | amber anchor apple';

    assert.equal(
        robloxBioContainsCode(`Welcome! ${code} Have a nice day.`, code),
        true
    );
});

test('rejects unrelated or incomplete codes', () => {
    const code = 'PetStake | amber anchor apple';

    assert.equal(
        robloxBioContainsCode('PetStake | amber anchor orange', code),
        false
    );
    assert.equal(robloxBioContainsCode('', code), false);
});
