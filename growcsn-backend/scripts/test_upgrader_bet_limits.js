const assert = require('assert');
const {
    upgraderCheckSendBetData,
    upgraderGetChanceTickets,
    upgraderGetPetPayout
} = require('../utils/upgrader');
const { readPs99Catalog } = require('../utils/ps99Catalog');

const minimumBet = 10000000 * 1000;
const maximumBet = 200000000000 * 1000;
const validBet = amount => ({ amount, petIds: ['valid-pet'], mode: 'under' });

assert.doesNotThrow(() => upgraderCheckSendBetData(validBet(minimumBet)));
assert.doesNotThrow(() => upgraderCheckSendBetData(validBet(maximumBet)));
assert.throws(
    () => upgraderCheckSendBetData(validBet(minimumBet - 1)),
    /minimum of 10,000,000 gems/
);
assert.throws(
    () => upgraderCheckSendBetData(validBet(maximumBet + 1)),
    /maximum of 200,000,000,000 gems/
);
assert.throws(
    () => upgraderCheckSendBetData(validBet(Infinity)),
    /bet amount is invalid/
);
assert.throws(
    () => upgraderCheckSendBetData({ ...validBet(minimumBet), petIds: [] }),
    /Select between 1 and 10 valid pets/
);
assert.throws(
    () => upgraderCheckSendBetData({ ...validBet(minimumBet), petIds: Array(11).fill('pet') }),
    /Select between 1 and 10 valid pets/
);
assert.throws(
    () => upgraderCheckSendBetData({ ...validBet(minimumBet), petIds: ['same-pet', 'same-pet'] }),
    /same pet more than once/
);

assert.strictEqual(upgraderGetChanceTickets(1000), 9000);
assert.strictEqual(upgraderGetChanceTickets(200), 45000);
assert.throws(() => upgraderGetChanceTickets(100), /multiplier is to low/);

const catalogItems = readPs99Catalog().items.map((item) => {
    if(item.value_available === false) { return null; }
    const variant = Array.isArray(item.variants)
        ? item.variants.find((value) => value.value_available !== false && Number(value.tokens) > 0)
        : null;
    if(!variant) { return null; }
    return {
        id: item.slug || variant.id || item.name,
        payout: Math.floor(Number(variant.tokens) * 1000)
    };
}).filter((item) => item !== null);
const catalogItem = catalogItems[0];
const secondCatalogItem = catalogItems.find((item) => item.id !== catalogItem.id);
assert.strictEqual(
    upgraderGetPetPayout([catalogItem.id]),
    catalogItem.payout
);
assert.strictEqual(
    upgraderGetPetPayout([catalogItem.id, secondCatalogItem.id]),
    catalogItem.payout + secondCatalogItem.payout
);
assert.throws(() => upgraderGetPetPayout(['not-a-catalog-pet']), /invalid or no longer available/);
assert.throws(() => upgraderGetPetPayout(Array(11).fill(catalogItem.id)), /Select between 1 and 10 valid pets/);

console.log('Upgrader bet limit and chance tests passed.');
