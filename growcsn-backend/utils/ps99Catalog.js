const fs = require('fs');
const path = require('path');

const backendCatalogPath = path.join(__dirname, '..', 'data', 'ps99-pet-values.json');
const frontendCatalogPath = path.join(
    __dirname,
    '..',
    '..',
    'growcsn-frontend',
    'src',
    'assets',
    'ps99-pet-values.json'
);
const catalogPath = fs.existsSync(backendCatalogPath) ? backendCatalogPath : frontendCatalogPath;

const catalogCache = new Map();

const readPs99Catalog = (filePath = catalogPath) => {
    const resolvedPath = path.resolve(filePath);
    const stats = fs.statSync(resolvedPath);
    const cached = catalogCache.get(resolvedPath);
    if (cached && cached.modifiedAt === stats.mtimeMs && cached.size === stats.size) {
        return cached.catalog;
    }

    const catalog = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
    if (!catalog || catalog.schemaVersion !== 1 || catalog.game !== 'PS99' || !Array.isArray(catalog.items)) {
        throw new Error('PS99 catalog must use schemaVersion 1 with game "PS99" and an items array');
    }

    catalogCache.set(resolvedPath, {
        modifiedAt: stats.mtimeMs,
        size: stats.size,
        catalog
    });
    return catalog;
};

module.exports = {
    catalogPath,
    readPs99Catalog
};
