function normalizeBioText(value) {
    return String(value || '')
        .normalize('NFKC')
        .replace(/[\u200B-\u200D\uFEFF]/g, ' ')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function robloxBioContainsCode(bioText, codeText) {
    const normalizedBio = normalizeBioText(bioText);
    const normalizedCode = normalizeBioText(codeText);

    return Boolean(
        normalizedBio &&
        normalizedCode &&
        normalizedBio.includes(normalizedCode)
    );
}

module.exports = robloxBioContainsCode;
