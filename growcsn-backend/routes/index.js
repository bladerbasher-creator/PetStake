const express = require('express');
const router = express.Router();
const axios = require('axios');
const { readPs99Catalog } = require('../utils/ps99Catalog');

module.exports = (io) => {
    router.get('/health', (req, res) => {
        res.status(200).json({ success: true });
    });

    router.get('/catalog/ps99', (req, res) => {
        try {
            const catalog = readPs99Catalog();
            res.set('Cache-Control', 'public, max-age=60');
            res.status(200).json({
                success: true,
                game: catalog.game,
                items: catalog.items,
                updatedAt: catalog.source?.syncedAt || null
            });
        } catch (error) {
            console.error('Failed to read PS99 catalog:', error.message);
            res.status(503).json({ success: false, message: 'PS99 catalog is unavailable.' });
        }
    });

    router.get('/catalog/ps99/meta', (req, res) => {
        try {
            const catalog = readPs99Catalog();
            res.set('Cache-Control', 'no-store');
            res.status(200).json({
                success: true,
                game: catalog.game,
                itemCount: catalog.items.length,
                updatedAt: catalog.source?.syncedAt || null
            });
        } catch (error) {
            console.error('Failed to read PS99 catalog metadata:', error.message);
            res.status(503).json({ success: false, message: 'PS99 catalog is unavailable.' });
        }
    });

    router.get('/catalog/ps99/image', async (req, res) => {
        let imageUrl;
        try {
            imageUrl = new URL(req.query.url);
        } catch (error) {
            return res.status(400).json({ success: false, message: 'A valid PS99 pet image URL is required.' });
        }

        if (
            imageUrl.origin !== 'https://petsimulatorvalues.com' ||
            !imageUrl.pathname.startsWith('/Admin/Image/Value/') ||
            imageUrl.search ||
            imageUrl.hash
        ) {
            return res.status(400).json({ success: false, message: 'The PS99 pet image URL is not allowed.' });
        }

        try {
            const response = await axios.get(imageUrl.href, {
                responseType: 'stream',
                timeout: 10000,
                maxRedirects: 0,
                headers: { Accept: 'image/*' }
            });
            const contentType = response.headers['content-type'];
            if (!contentType || !contentType.toLowerCase().startsWith('image/')) {
                response.data.destroy();
                return res.status(502).json({ success: false, message: 'The PS99 pet image response is invalid.' });
            }

            res.set('Content-Type', contentType);
            res.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
            response.data.on('error', (error) => {
                console.error('Failed to stream PS99 pet image:', error.message);
                if (!res.headersSent) {
                    res.status(502).end();
                } else {
                    res.destroy(error);
                }
            });
            response.data.pipe(res);
        } catch (error) {
            console.error('Failed to load PS99 pet image:', error.message);
            if (!res.headersSent) {
                res.status(502).json({ success: false, message: 'Unable to load the PS99 pet image.' });
            }
        }
    });

    router.use('/captcha', require('./captcha')());
    router.use('/auth', require('./auth')());
    router.use('/callback', require('./callback')(io));
    router.use('/bot', require('./bot')(io));
    router.use('/admin', require('./admin')(io));

    return router;
}
