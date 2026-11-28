const assert = require('assert');
const {
    generalCheckSendPromoClaimData
} = require('../utils/general/promo');

assert.doesNotThrow(() => generalCheckSendPromoClaimData({ code: 'release' }));
assert.throws(
    () => generalCheckSendPromoClaimData({}),
    /Your entered promo code is invalid/
);
assert.throws(
    () => generalCheckSendPromoClaimData({ code: 'not valid?' }),
    /Your entered promo code is invalid/
);

console.log('Promo claim validation tests passed.');
