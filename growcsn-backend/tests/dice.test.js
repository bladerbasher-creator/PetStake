const assert = require('assert');
const {
    diceGetMultiplier,
    diceGetPayout,
    diceGetOutcome,
    diceCheckSendBetData,
    diceCheckSendBetUser
} = require('../utils/dice');
const { generalSanitizeBets } = require('../utils/general/user');

assert.strictEqual(diceGetMultiplier(1), 570);
assert.strictEqual(diceGetMultiplier(2), 285);
assert.strictEqual(diceGetMultiplier(3), 190);
assert.strictEqual(diceGetMultiplier(6), 95);
assert.strictEqual(diceGetPayout(1000, diceGetMultiplier(1)), 5700);
assert.strictEqual(diceGetPayout(1000, diceGetMultiplier(2)), 2850);
assert.strictEqual(diceGetPayout(1000, diceGetMultiplier(4)), 1420);

for(let nonce = 0; nonce < 100; nonce++) {
    const outcome = diceGetOutcome('server-seed', nonce, 'client-seed');
    assert(Number.isInteger(outcome) && outcome >= 1 && outcome <= 6);
}
assert.strictEqual(diceGetOutcome('server-seed', 4, 'client-seed'), diceGetOutcome('server-seed', 4, 'client-seed'));

assert.doesNotThrow(() => diceCheckSendBetData({ amount: 1000, selectedFaces: [3, 6] }));
assert.throws(() => diceCheckSendBetData({ amount: 1000, selectedFaces: [] }));
assert.throws(() => diceCheckSendBetData({ amount: 1000, selectedFaces: [2, 2] }));
assert.throws(() => diceCheckSendBetData({ amount: 1000, selectedFaces: [7] }));
assert.throws(() => diceCheckSendBetData({ amount: 1.5, selectedFaces: [2] }));
assert.throws(() => diceCheckSendBetUser({ amount: 1000, selectedFaces: [1] }, { balance: 999 }));

const activeSeedGame = {
    method: 'dice',
    fair: {
        seed: {
            seedClient: 'client',
            seedServer: 'not-yet-revealed',
            hash: 'seed-hash',
            state: 'active'
        }
    }
};
generalSanitizeBets([activeSeedGame]);
assert.strictEqual(activeSeedGame.fair.seed.seedServer, undefined);

const completedSeedGame = {
    method: 'dice',
    fair: {
        seed: {
            seedClient: 'client',
            seedServer: 'revealed-after-rotation',
            hash: 'seed-hash',
            state: 'completed'
        }
    }
};
generalSanitizeBets([completedSeedGame]);
assert.strictEqual(completedSeedGame.fair.seed.seedServer, 'revealed-after-rotation');

console.log('Dice validation and payout tests passed.');
