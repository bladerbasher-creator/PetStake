const assert = require('node:assert/strict');
const test = require('node:test');
const extractRobloxAboutDescription = require('../utils/auth/robloxProfile');

test('extracts the description from Roblox profile About component', () => {
    assert.equal(
        extractRobloxAboutDescription({ components: { About: { description: 'PetStake | amber anchor apple' } } }),
        'PetStake | amber anchor apple'
    );
});

test('returns null when Roblox omits the About description', () => {
    assert.equal(extractRobloxAboutDescription({ components: { UserProfileHeader: {} } }), null);
    assert.equal(extractRobloxAboutDescription(null), null);
});
