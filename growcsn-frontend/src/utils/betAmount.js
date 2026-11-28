const BET_AMOUNT_SUFFIXES = {
    k: 1000,
    m: 1000000,
    b: 1000000000,
    t: 1000000000000
};

export const sanitizeBetAmountInput = (value) => {
    const input = String(value === null || value === undefined ? '' : value)
        .toLowerCase()
        .replace(',', '.')
        .replace(/[^0-9.kmbt]/g, '');
    const suffixIndex = input.search(/[kmbt]/);
    const suffix = suffixIndex === -1 ? '' : input.charAt(suffixIndex);
    let amount = suffixIndex === -1 ? input : input.slice(0, suffixIndex);

    amount = amount.replace(/[kmbt]/g, '');
    const decimalIndex = amount.indexOf('.');
    if(decimalIndex !== -1) {
        amount = amount.slice(0, decimalIndex + 1) + amount.slice(decimalIndex + 1).replace(/\./g, '').slice(0, 2);
    }

    return amount + suffix;
};

export const parseBetAmount = (value) => {
    const match = String(value === null || value === undefined ? '' : value)
        .trim()
        .toLowerCase()
        .match(/^((?:\d+(?:\.\d{0,2})?|\.\d{1,2}))([kmbt]?)$/);

    if(!match) {
        return null;
    }

    const suffixMultiplier = match[2] ? BET_AMOUNT_SUFFIXES[match[2]] : 1;
    const amount = Number(match[1]) * suffixMultiplier;
    const internalAmount = Math.floor(amount * 1000);

    return Number.isSafeInteger(internalAmount) && internalAmount > 0 ? internalAmount : null;
};

export const formatBetAmountInput = (internalAmount) => {
    const amount = internalAmount / 1000;
    const suffixes = [
        { suffix: 'T', divisor: 1000000000000 },
        { suffix: 'B', divisor: 1000000000 },
        { suffix: 'M', divisor: 1000000 },
        { suffix: 'K', divisor: 1000 }
    ];
    const unit = suffixes.find((entry) => amount >= entry.divisor);

    return unit ? `${parseFloat((amount / unit.divisor).toFixed(2))}${unit.suffix}` : amount.toFixed(2);
};
