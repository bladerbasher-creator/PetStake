const assert = require('assert');
const {
    battlesGetAmountGame,
    battlesGetAmountWin
} = require('../utils/battles');

const ps99Item = { _id: 'ps99-huges-example', amountFixed: 177170000000 };
const ps99Box = {
    amount: 203745500000,
    items: [{ item: ps99Item, tickets: 100000 }]
};

assert.strictEqual(
    battlesGetAmountGame([{ box: ps99Box, count: 1 }]),
    ps99Box.amount,
    'PS99 box costs should not be scaled a second time'
);
assert.strictEqual(
    battlesGetAmountWin({
        boxes: [{ box: ps99Box, count: 1 }],
        bets: [{ outcomes: [1] }, { outcomes: [1] }]
    }),
    ps99Item.amountFixed * 2,
    'PS99 payouts should not be scaled a second time'
);

const legacyItem = { _id: 'legacy-item-id', amountFixed: 1000 };
const legacyBox = { amount: 1000, items: [{ item: legacyItem, tickets: 100000 }] };
assert.strictEqual(
    battlesGetAmountGame([{ box: legacyBox, count: 1 }]),
    1000000,
    'Legacy box costs should retain their existing scale'
);
assert.strictEqual(
    battlesGetAmountWin({
        boxes: [{ box: legacyBox, count: 1 }],
        bets: [{ outcomes: [1] }]
    }),
    1000000,
    'Legacy payouts should retain their existing scale'
);

console.log('Battle value scale tests passed.');
