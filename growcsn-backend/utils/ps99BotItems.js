const { readPs99Catalog } = require('./ps99Catalog');

const PS99_MINIMUM_DEPOSIT_GEMS = 10000000;
const GEMS_TO_INTERNAL_AMOUNT = 1000;

const normalizeText = (text) => String(text || '').trim().toLowerCase().replace(/[\s_-]+/g, ' ');

const getBotItemDetails = (item) => {
    if(item === undefined || item === null || typeof item !== 'object') {
        return null;
    }

    const identifiers = [item.uniqueId, item.variantId, item.name]
        .filter((value) => typeof value === 'string' && value.trim().length > 0)
        .map((value) => value.trim());
    if(identifiers.length === 0) {
        return null;
    }

    const catalog = readPs99Catalog();
    let catalogItem = null;
    let matchedVariant = null;

    for(const identifier of identifiers) {
        const normalizedIdentifier = normalizeText(identifier);
        for(const candidate of catalog.items) {
            if(candidate.value_available === false) {
                continue;
            }

            const variant = Array.isArray(candidate.variants)
                ? candidate.variants.find((value) => value.value_available !== false && normalizeText(value.id) === normalizedIdentifier)
                : null;
            if(variant) {
                catalogItem = candidate;
                matchedVariant = variant;
                break;
            }

            if([
                candidate.slug,
                candidate.name,
                candidate.display_name
            ].some((value) => normalizeText(value) === normalizedIdentifier)) {
                catalogItem = candidate;
                matchedVariant = Array.isArray(candidate.variants)
                    ? candidate.variants.find((value) => value.value_available !== false && normalizeText(value.display_name) === normalizedIdentifier)
                    : null;
                break;
            }
        }
        if(catalogItem) {
            break;
        }
    }

    if(!catalogItem) {
        return null;
    }

    const requestedVariant = typeof item.variant === 'string' ? normalizeText(item.variant) : '';
    const variants = Array.isArray(catalogItem.variants) ? catalogItem.variants : [];
    const variant = matchedVariant ||
        variants.find((value) => value.value_available !== false && requestedVariant !== '' && normalizeText(value.variant) === requestedVariant) ||
        variants.find((value) => value.value_available !== false && normalizeText(value.variant) === 'normal') ||
        (variants.length === 1 && variants[0].value_available !== false ? variants[0] : null);
    const tokenValue = Number(variant?.tokens ?? catalogItem.variant_tokens?.[variant?.variant || 'Normal'] ?? 0);
    if(!Number.isFinite(tokenValue) || tokenValue <= 0) {
        return null;
    }

    return {
        tokens: tokenValue,
        uniqueId: catalogItem.slug || (variant && variant.id) || catalogItem.name,
        name: catalogItem.display_name || catalogItem.name
    };
};

const getBotItemTokenValue = (item) => {
    const details = getBotItemDetails(item);
    return details ? details.tokens : null;
};

const calculatePs99Deposit = (items, gameGemAmount) => {
    if(items !== undefined && Array.isArray(items) !== true) {
        throw new Error('Deposit items are invalid.');
    }

    const gems = gameGemAmount === undefined ? 0 : gameGemAmount;
    if(typeof gems !== 'number' || Number.isSafeInteger(gems) !== true || gems < 0) {
        throw new Error('Deposit amount is invalid.');
    }

    let totalGems = gems;
    const stockCounts = {};
    const normalizedItems = [];

    for(const item of items || []) {
        const count = Number(item && (item.qty !== undefined ? item.qty : item.count !== undefined ? item.count : 1));
        if(!Number.isInteger(count) || count <= 0) {
            throw new Error(`Invalid deposit quantity for ${item && (item.name || item.uniqueId) || 'unknown'}.`);
        }

        const details = getBotItemDetails(item);
        if(!details) {
            throw new Error(`Deposit item has no valid PS99 value: ${item.name || item.uniqueId || 'unknown'}`);
        }

        totalGems += details.tokens * count;
        if(!Number.isFinite(totalGems) || totalGems > Number.MAX_SAFE_INTEGER / GEMS_TO_INTERNAL_AMOUNT) {
            throw new Error('Deposit value is invalid.');
        }

        stockCounts[details.uniqueId] = (stockCounts[details.uniqueId] || 0) + count;
        normalizedItems.push({
            uniqueId: details.uniqueId,
            name: details.name,
            count,
            amount: details.tokens
        });
    }

    if(totalGems < PS99_MINIMUM_DEPOSIT_GEMS) {
        throw new Error(`The minimum PS99 deposit is ${PS99_MINIMUM_DEPOSIT_GEMS.toLocaleString('en-US')} Gems.`);
    }

    const amount = Math.floor(totalGems * GEMS_TO_INTERNAL_AMOUNT);
    if(!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error('Deposit value is invalid.');
    }

    return { amount, gems: totalGems, items: normalizedItems, stockCounts };
};

module.exports = {
    PS99_MINIMUM_DEPOSIT_GEMS,
    calculatePs99Deposit,
    getBotItemDetails,
    getBotItemTokenValue
};
