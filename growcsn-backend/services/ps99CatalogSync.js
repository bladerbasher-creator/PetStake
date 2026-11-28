const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const { catalogPath, readPs99Catalog } = require('../utils/ps99Catalog');

const SOURCE_ORIGIN = 'https://petsimulatorvalues.com';
const SOURCE_URL = `${SOURCE_ORIGIN}/values.php`;
const SOURCE_NAME = 'petsimulatorvalues.com';
const CATEGORIES = ['Gargantuans', 'Titanics', 'Huges'];
const MAX_PAGES_PER_CATEGORY = 200;
const DEFAULT_PAGE_DELAY_MS = 350;
const DEFAULT_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000;
const UNPRICED_VALUES = new Set(['N/A', 'SOON', 'O/C', 'PRICELESS', '?']);

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const slugify = (value) => value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const parseCompactValue = (rawValue) => {
    const normalized = String(rawValue || '').replace(/,/g, '').trim();
    const match = normalized.match(/^(\d+(?:\.\d+)?)\s*(K|M|B|T|Q|QA|QI|S|SP)?$/i);
    if (!match) {
        throw new Error(`Unsupported PS99 value "${rawValue}"`);
    }

    const multipliers = {
        '': 1,
        K: 1e3,
        M: 1e6,
        B: 1e9,
        T: 1e12,
        Q: 1e15,
        QA: 1e15,
        QI: 1e18,
        S: 1e21,
        SP: 1e24
    };
    const suffix = (match[2] || '').toUpperCase();
    const multiplier = multipliers[suffix] || multipliers[''];
    const value = Number(match[1]) * multiplier;
    if (!Number.isFinite(value) || value <= 0) {
        throw new Error(`Invalid PS99 value "${rawValue}"`);
    }

    return value;
};

const getMaxPage = (html) => {
    const $ = cheerio.load(html);
    let maxPage = 1;

    $('nav.pager a[href]').each((index, element) => {
        const href = $(element).attr('href');
        if (!href) return;
        const page = Number(new URL(href, SOURCE_ORIGIN).searchParams.get('page') || 1);
        if (Number.isInteger(page) && page > maxPage) {
            maxPage = page;
        }
    });

    return maxPage;
};

const normalizeSourceUrl = (rawUrl, label) => {
    let url;
    try {
        url = new URL(rawUrl, SOURCE_ORIGIN);
    } catch (error) {
        throw new Error(`Invalid ${label} URL in PS99 source`);
    }

    if (url.protocol !== 'https:' || url.hostname !== 'petsimulatorvalues.com') {
        throw new Error(`Unexpected ${label} host in PS99 source: ${url.hostname}`);
    }

    return url.href;
};

const parsePetCards = (html, category, { onUnpriced = () => {} } = {}) => {
    const $ = cheerio.load(html);
    const cards = $('a.pet').toArray();
    if (cards.length === 0) {
        throw new Error(`No pet cards found for PS99 category "${category}"`);
    }

    return cards.map((element) => {
        const card = $(element);
        const name = card.find('.pet-name').first().text().replace(/\s+/g, ' ').trim();
        const variant = card.find('.pet-variant').first().text().replace(/\s+/g, ' ').trim() || 'Normal';
        const valueText = card.find('.value').first().text().replace(/\s+/g, ' ').trim();
        const imageSource = card.find('.pet-art img').first().attr('src');
        const detailsSource = card.attr('href');

        if (!name || !imageSource || !detailsSource) {
            throw new Error(`Incomplete pet card in PS99 category "${category}"`);
        }

        const valueAvailable = !UNPRICED_VALUES.has(valueText.toUpperCase());
        if (!valueAvailable) {
            onUnpriced({ name, valueText });
        }

        let tokens;
        if (valueAvailable) {
            try {
                tokens = parseCompactValue(valueText);
            } catch (error) {
                throw new Error(`Invalid value for PS99 pet "${name}": ${error.message}`);
            }
        } else {
            tokens = 0;
        }

        const slug = `ps99-${slugify(`${category}-${name}`)}`;
        if (slug === 'ps99-') {
            throw new Error(`Could not create a stable id for PS99 pet "${name}"`);
        }

        const imageUrl = normalizeSourceUrl(imageSource, 'image');
        if (!new URL(imageUrl).pathname.startsWith('/Admin/Image/Value/')) {
            throw new Error(`Unexpected PS99 image path for "${name}"`);
        }
        return {
            slug,
            name,
            display_name: name,
            category,
            image_url: imageUrl,
            source_url: normalizeSourceUrl(detailsSource, 'details'),
            source: SOURCE_NAME,
            value_available: valueAvailable,
            value_label: valueText,
            variants: [{
                id: slug,
                variant,
                display_name: name,
                tokens,
                value_available: valueAvailable,
                value_label: valueText,
                image_url: imageUrl
            }]
        };
    });
};

const buildPageUrl = (category, page) => {
    const url = new URL(SOURCE_URL);
    url.searchParams.set('category', category);
    url.searchParams.set('search', '');
    url.searchParams.set('sort', 'name');
    if (page > 1) {
        url.searchParams.set('page', String(page));
    }
    return url.href;
};

const fetchPage = async (category, page) => {
    const url = buildPageUrl(category, page);
    let lastError;

    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            const response = await axios.get(url, {
                timeout: 20000,
                maxContentLength: 10 * 1024 * 1024,
                responseType: 'text',
                headers: {
                    Accept: 'text/html',
                    'User-Agent': 'BloxyBet-PS99-Catalog-Sync/1.0'
                }
            });
            if (response.status !== 200 || typeof response.data !== 'string') {
                throw new Error(`Unexpected PS99 source response for ${category} page ${page}`);
            }
            return response.data;
        } catch (error) {
            lastError = error;
            const status = error.response && error.response.status;
            if (status === 404 || attempt === 2) {
                break;
            }
            await sleep(status === 429 ? 5000 : 1000 * (attempt + 1));
        }
    }

    throw new Error(`Failed to fetch PS99 ${category} page ${page}: ${lastError.message}`);
};

const fetchCategory = async (category, pageDelayMs) => {
    const firstPage = await fetchPage(category, 1);
    const maxPage = getMaxPage(firstPage);
    if (maxPage > MAX_PAGES_PER_CATEGORY) {
        throw new Error(`PS99 category "${category}" exceeded the ${MAX_PAGES_PER_CATEGORY}-page limit`);
    }

    let unpricedItems = 0;
    const parsePage = (html) => parsePetCards(html, category, {
        onUnpriced: () => { unpricedItems += 1; }
    });
    const items = parsePage(firstPage);
    for (let page = 2; page <= maxPage; page += 1) {
        await sleep(pageDelayMs);
        const html = await fetchPage(category, page);
        items.push(...parsePage(html));
    }

    return { items, unpricedItems };
};

const fetchPs99Catalog = async ({ pageDelayMs = DEFAULT_PAGE_DELAY_MS, logger = console } = {}) => {
    const items = [];
    let unpricedItems = 0;
    for (const category of CATEGORIES) {
        const categoryResult = await fetchCategory(category, pageDelayMs);
        if (categoryResult.items.length === 0) {
            throw new Error(`PS99 source returned no items for "${category}"`);
        }
        logger.log(`[ps99-catalog] fetched ${categoryResult.items.length} ${category}; skipped ${categoryResult.unpricedItems} unpriced`);
        items.push(...categoryResult.items);
        unpricedItems += categoryResult.unpricedItems;
    }

    const bySlug = new Map();
    for (const item of items) {
        const existing = bySlug.get(item.slug);
        if (existing && JSON.stringify(existing) !== JSON.stringify(item)) {
            throw new Error(`Conflicting duplicate PS99 catalog item "${item.name}"`);
        }
        bySlug.set(item.slug, item);
    }

    return { items: Array.from(bySlug.values()), unpricedItems };
};

const writeCatalogAtomically = async (filePath, catalog) => {
    const tempPath = `${filePath}.${process.pid}.tmp`;
    await fs.promises.writeFile(tempPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

    let lastError;
    for (let attempt = 0; attempt < 6; attempt += 1) {
        try {
            await fs.promises.rename(tempPath, filePath);
            return;
        } catch (error) {
            lastError = error;
            if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || attempt === 5) {
                break;
            }
            await sleep(500 * (attempt + 1));
        }
    }

    try {
        await fs.promises.unlink(tempPath);
    } catch (cleanupError) {
        lastError.cleanupError = cleanupError;
    }
    throw lastError;
};

const runPs99CatalogSync = async ({
    filePath = catalogPath,
    pageDelayMs = DEFAULT_PAGE_DELAY_MS,
    logger = console
} = {}) => {
    const currentCatalog = readPs99Catalog(filePath);
    const fetched = await fetchPs99Catalog({ pageDelayMs, logger });
    const sourceItems = fetched.items;
    if (sourceItems.length === 0) {
        throw new Error('PS99 source returned an empty catalog; existing data was left unchanged');
    }

    const sourceSlugs = new Set(sourceItems.map((item) => item.slug));
    const localItems = currentCatalog.items.filter((item) =>
        item && item.source !== SOURCE_NAME && !sourceSlugs.has(item.slug)
    );
    const catalog = {
        schemaVersion: 1,
        game: 'PS99',
        source: {
            name: SOURCE_NAME,
            url: SOURCE_URL,
            categories: CATEGORIES,
            syncedAt: new Date().toISOString()
        },
        items: [...sourceItems, ...localItems]
    };

    await writeCatalogAtomically(filePath, catalog);
    const summary = {
        sourceItems: sourceItems.length,
        valuedItems: sourceItems.length - fetched.unpricedItems,
        unpricedItems: fetched.unpricedItems,
        preservedLocalItems: localItems.length,
        totalItems: catalog.items.length,
        syncedAt: catalog.source.syncedAt
    };
    logger.log(`[ps99-catalog] sync complete ${JSON.stringify(summary)}`);
    return summary;
};

const startPs99CatalogSync = ({
    logger = console,
    intervalMs = Number(process.env.PS99_CATALOG_SYNC_INTERVAL_MS || DEFAULT_SYNC_INTERVAL_MS)
} = {}) => {
    if (!Number.isFinite(intervalMs) || intervalMs < 60000) {
        throw new Error('PS99_CATALOG_SYNC_INTERVAL_MS must be at least 60000 milliseconds');
    }

    let activeSync = null;
    const run = () => {
        if (activeSync) {
            return activeSync;
        }
        activeSync = runPs99CatalogSync({ logger })
            .catch((error) => {
                logger.error(`[ps99-catalog] sync failed: ${error.message}`);
                throw error;
            })
            .finally(() => {
                activeSync = null;
            });
        return activeSync;
    };

    run().catch(() => {});
    const timer = setInterval(() => run().catch(() => {}), intervalMs);
    timer.unref();
    return {
        run,
        stop: () => clearInterval(timer)
    };
};

if (require.main === module) {
    runPs99CatalogSync()
        .then((summary) => console.log(JSON.stringify(summary)))
        .catch((error) => {
            console.error(error);
            process.exitCode = 1;
        });
}

module.exports = {
    CATEGORIES,
    DEFAULT_PAGE_DELAY_MS,
    getMaxPage,
    parseCompactValue,
    parsePetCards,
    writeCatalogAtomically,
    fetchPs99Catalog,
    runPs99CatalogSync,
    startPs99CatalogSync
};
