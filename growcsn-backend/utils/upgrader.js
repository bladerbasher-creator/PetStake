const { readPs99Catalog } = require('./ps99Catalog');

const UPGRADER_MIN_GEMS = 10000000;
const UPGRADER_MAX_GEMS = 200000000000;
const GEMS_TO_INTERNAL_AMOUNT = 1000;

const upgraderCheckGetItemListData = (data) => {
    if(data === undefined || data === null) {
        throw new Error('Something went wrong. Please try again in a few seconds.');
    } else if(data.page === undefined || isNaN(data.page) === true || data.page <= 0) {
        throw new Error('Your entered page is invalid.');
    } else if(data.search === undefined || typeof data.search !== 'string') {
        throw new Error('Your entered keyword is invalid.');
    } else if(data.sort === undefined || typeof data.sort !== 'string' || ['highest', 'lowest'].includes(data.sort) === false) {
        throw new Error('Your entered sort value is invalid.');
    }
}

const upgraderCheckSendBetData = (data) => {
    if(data === undefined || data === null) {
        throw new Error('Something went wrong. Please try again in a few seconds.');
    } else if(data.amount === undefined || !Number.isFinite(Number(data.amount)) || Math.floor(data.amount) <= 0) {
        throw new Error('Your entered bet amount is invalid.');
    } else if(Array.isArray(data.petIds) !== true || data.petIds.length <= 0 || data.petIds.length > 10 || data.petIds.some((petId) => typeof petId !== 'string' || petId.trim() === '')) {
        throw new Error('Select between 1 and 10 valid pets.');
    } else if(new Set(data.petIds).size !== data.petIds.length) {
        throw new Error('You cannot select the same pet more than once.');
    } else if(data.mode === undefined || typeof data.mode !== 'string' || ['under', 'over'].includes(data.mode) === false) {
        throw new Error('Your entered bet multiplier is invalid.');
    } else if(Math.floor(data.amount) < UPGRADER_MIN_GEMS * GEMS_TO_INTERNAL_AMOUNT) {
        throw new Error(`You can only bet a minimum of ${UPGRADER_MIN_GEMS.toLocaleString('en-US')} gems per game.`);
    } else if(Math.floor(data.amount) > UPGRADER_MAX_GEMS * GEMS_TO_INTERNAL_AMOUNT) {
        throw new Error(`You can only bet a maximum of ${UPGRADER_MAX_GEMS.toLocaleString('en-US')} gems per game.`);
    }
}

const upgraderCheckSendBetUser = (data, user) => {
    if(user.balance < Math.floor(data.amount)) {
        throw new Error('You don’t have enough balance for this action.');
    }
}

const upgraderCheckSendBetSeed = (seedDatabase) => {
    if(seedDatabase === null) {
        throw new Error('You need to generate a server seed first.');
    }
}

const upgraderCheckSendBetMultiplier = (multiplier) => {
    if(!Number.isSafeInteger(multiplier) || multiplier <= 100) {
        throw new Error('Your entered bet multiplier is to low.');
    }
}

const upgraderGetPetPayout = (petIds) => {
    if(Array.isArray(petIds) !== true || petIds.length <= 0 || petIds.length > 10 || new Set(petIds).size !== petIds.length) {
        throw new Error('Select between 1 and 10 valid pets.');
    }

    const items = readPs99Catalog().items;
    const selectedItems = new Map();

    for(const item of items) {
        if(item.value_available === false) { continue; }

        const variants = Array.isArray(item.variants) ? item.variants : [];
        const variant = variants.find((value) => value.value_available !== false && Number(value.tokens) > 0);
        const itemId = item.slug || (variant && variant.id) || item.name;

        if(typeof itemId === 'string' && variant !== undefined) {
            selectedItems.set(itemId, variant);
        }
    }

    let payout = 0;
    for(const petId of petIds) {
        const variant = selectedItems.get(petId);
        const petValue = variant === undefined ? NaN : Number(variant.tokens);
        const petPayout = Math.floor(petValue * GEMS_TO_INTERNAL_AMOUNT);

        if(!Number.isSafeInteger(petPayout) || petPayout <= 0) {
            throw new Error('One or more selected pets are invalid or no longer available.');
        }

        payout += petPayout;
        if(!Number.isSafeInteger(payout)) {
            throw new Error('The selected pets have an invalid combined value.');
        }
    }

    return payout;
}

const upgraderGetChanceTickets = (multiplier) => {
    upgraderCheckSendBetMultiplier(multiplier);
    return Math.floor(9000 / multiplier * 1000);
}

module.exports = {
    upgraderCheckGetItemListData,
    upgraderCheckSendBetData,
    upgraderCheckSendBetUser,
    upgraderCheckSendBetSeed,
    upgraderCheckSendBetMultiplier,
    upgraderGetPetPayout,
    upgraderGetChanceTickets
}