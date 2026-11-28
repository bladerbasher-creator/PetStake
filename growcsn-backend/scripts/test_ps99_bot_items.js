const assert = require('assert');
const { readPs99Catalog } = require('../utils/ps99Catalog');
const {
    calculatePs99Deposit,
    getBotItemDetails,
    getBotItemTokenValue,
    PS99_MINIMUM_DEPOSIT_GEMS
} = require('../utils/ps99BotItems');

const catalog = readPs99Catalog();
const hugeCat = catalog.items.find((item) => item.name === 'Huge Cat');
assert(hugeCat && hugeCat.variants && hugeCat.variants[0].tokens > 0, 'Expected Huge Cat to have a catalog value.');
assert.strictEqual(
    getBotItemTokenValue({ name: 'Huge Cat' }),
    hugeCat.variants[0].tokens,
    'Deposit names from the Lua trade should resolve to the PS99 catalog.'
);

const hugeCatDetails = getBotItemDetails({ name: 'Huge Cat' });
assert(hugeCatDetails, 'Expected Huge Cat to resolve for deposit stock.');
const combinedDeposit = calculatePs99Deposit([
    { name: 'Huge Cat', qty: 2 }
], 1);
assert.strictEqual(combinedDeposit.gems, (hugeCatDetails.tokens * 2) + 1, 'Pet value and game Gems should be combined.');
assert(combinedDeposit.gems >= PS99_MINIMUM_DEPOSIT_GEMS, 'The combined value should satisfy the minimum.');
assert.strictEqual(combinedDeposit.amount, combinedDeposit.gems * 1000, 'Site balance uses 1,000 internal units per Gem.');
assert.strictEqual(combinedDeposit.stockCounts[hugeCatDetails.uniqueId], 2, 'Deposited pets should increase stock by their quantity.');

const gemsOnlyDeposit = calculatePs99Deposit([], PS99_MINIMUM_DEPOSIT_GEMS);
assert.strictEqual(gemsOnlyDeposit.amount, 10000000000, 'A 10M game-Gem deposit should credit 10B internal units.');
assert.throws(
    () => calculatePs99Deposit([], PS99_MINIMUM_DEPOSIT_GEMS - 1),
    /minimum PS99 deposit/i,
    'Deposits below 10M combined Gems should be rejected.'
);

const goldenVariant = catalog.items.find((item) => item.name === 'Golden Huge Cataclysm Bear');
assert(goldenVariant && goldenVariant.variants && goldenVariant.variants[0].tokens > 0, 'Expected a priced Golden variant.');
assert.strictEqual(
    getBotItemTokenValue({ name: goldenVariant.display_name }),
    goldenVariant.variants[0].tokens,
    'The selected variant should use its own catalog price.'
);
assert.strictEqual(
    getBotItemTokenValue({ uniqueId: goldenVariant.variants[0].id }),
    goldenVariant.variants[0].tokens,
    'Catalog variant IDs should resolve to their own price.'
);

const unpricedVariant = catalog.items.find((item) => item.name === 'Golden Titanic Cat');
assert(unpricedVariant, 'Expected Golden Titanic Cat in the catalog.');
assert.strictEqual(
    getBotItemTokenValue({ name: unpricedVariant.display_name }),
    null,
    'Catalog variants with no value should be rejected.'
);

console.log('PS99 bot item value checks passed.');
