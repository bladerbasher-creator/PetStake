const crypto = require('crypto');

const diceGetMultiplier = (selectedFaceCount) => Math.floor(570 / selectedFaceCount);

const diceGetPayout = (amount, multiplier) => {
    const payout = BigInt(amount) * BigInt(multiplier) / BigInt(100);

    if(payout > BigInt(Number.MAX_SAFE_INTEGER)) {
        throw new Error('Your potential payout exceeds the maximum supported amount.');
    }

    return Number(payout);
}

const diceGetOutcome = (seedServer, nonce, seedClient) => {
    const combined = `${seedServer}-${nonce}-${seedClient}`;
    const hash = crypto.createHash('sha256').update(combined).digest('hex');
    const value = parseInt(hash.slice(0, 13), 16);

    return Math.floor((value / 0x10000000000000) * 6) + 1;
}

const diceCheckSendBetData = (data) => {
    if(data === undefined || data === null) {
        throw new Error('Something went wrong. Please try again in a few seconds.');
    }

    const amount = Number(data.amount);
    if(!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error('You’ve entered an invalid bet amount.');
    }

    if(!Array.isArray(data.selectedFaces) || data.selectedFaces.length < 1 || data.selectedFaces.length > 6) {
        throw new Error('Choose at least one dice face.');
    }

    const validFaces = data.selectedFaces.every((face) => Number.isInteger(face) && face >= 1 && face <= 6);
    if(!validFaces || new Set(data.selectedFaces).size !== data.selectedFaces.length) {
        throw new Error('Your selected dice faces are invalid.');
    }
}

const diceGetAmountLimit = (setting, fallback, defaultValue) => {
    const value = Number(process.env[setting] || process.env[fallback]);
    const amount = Math.floor(value * 1000);

    return Number.isSafeInteger(amount) && amount > 0 ? amount : defaultValue;
}

const diceCheckSendBetUser = (data, user) => {
    const amount = Number(data.amount);
    const multiplier = diceGetMultiplier(data.selectedFaces.length);
    const minAmount = diceGetAmountLimit('DICE_MIN_AMOUNT', 'MINES_MIN_AMOUNT', 1);
    const maxAmount = diceGetAmountLimit('DICE_MAX_AMOUNT', 'MINES_MAX_AMOUNT', Number.MAX_SAFE_INTEGER);
    const maxProfit = diceGetAmountLimit('DICE_MAX_PROFIT', 'ROLL_MAX_PROFIT', Number.MAX_SAFE_INTEGER);

    if(user === undefined || user === null) {
        throw new Error('Something went wrong. Please try again in a few seconds.');
    } else if(amount < minAmount) {
        throw new Error(`You can only bet a min amount of DL${(minAmount / 1000).toFixed(2)} per game.`);
    } else if(amount > maxAmount) {
        throw new Error(`You can only bet a max amount of DL${(maxAmount / 1000).toFixed(2)} per game.`);
    } else if(amount > user.balance) {
        throw new Error('You don’t have enough balance for this action.');
    } else if(diceGetPayout(amount, multiplier) > maxProfit) {
        throw new Error(`You can only win a max amount of DL${(maxProfit / 1000).toFixed(2)} per game.`);
    }
}

module.exports = {
    diceGetMultiplier,
    diceGetPayout,
    diceGetOutcome,
    diceCheckSendBetData,
    diceCheckSendBetUser
}
