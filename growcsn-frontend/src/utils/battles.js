export const getBattleGemCost = (boxes) => {
    if(!Array.isArray(boxes)) {
        return 0;
    }

    return boxes.reduce((total, entry) => {
        const amount = Number(entry && entry.box && entry.box.amount);
        const count = Number(entry && entry.count);

        return Number.isFinite(amount) && Number.isFinite(count)
            ? total + (amount * count)
            : total;
    }, 0);
}
