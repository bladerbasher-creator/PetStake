const formatCompactValue = (value) => value.toFixed(2).replace(/\.?0+$/, '');

const formatCompactAmount = (amount, uppercaseSuffix) => {
    if(amount === 0) {
        return '0';
    }

    const units = [
        { value: 1000000000000, suffix: 't' },
        { value: 1000000000, suffix: 'b' },
        { value: 1000000, suffix: 'm' },
        { value: 1000, suffix: 'k' }
    ];
    let unit = units.find((item) => Math.abs(amount) >= item.value);

    if(unit === undefined) {
        return amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
    }

    let compactAmount = Math.round((amount / unit.value) * 100) / 100;
    const unitIndex = units.indexOf(unit);

    if(Math.abs(compactAmount) >= 1000 && unitIndex > 0) {
        unit = units[unitIndex - 1];
        compactAmount = Math.round((amount / unit.value) * 100) / 100;
    }

    const suffix = uppercaseSuffix ? unit.suffix.toUpperCase() : unit.suffix;
    return formatCompactValue(compactAmount) + suffix;
}

export default function formatAmount(rawAmount) {
    const rawValue = Number(rawAmount);

    if(Number.isFinite(rawValue) !== true) {
        return String(rawValue);
    }

    return formatCompactAmount(Math.floor(rawValue / 10) / 100, false);
}

export function formatGemValue(rawValue) {
    const amount = Number(rawValue);

    if(Number.isFinite(amount) !== true) {
        return String(amount);
    }

    return formatCompactAmount(Math.floor(amount * 100) / 100, true);
}
