const express = require('express');
const router = express.Router();

const User = require('../../database/models/User');
const RobuxOffer = require('../../database/models/RobuxOffer');
const RobuxTransaction = require('../../database/models/RobuxTransaction');
const Report = require('../../database/models/Report');
const Setting = require('../../database/models/Setting');
const { authorizeBot } = require('../../middleware/auth');

const { calculatePs99Deposit, getBotItemTokenValue } = require('../../utils/ps99BotItems');
const { settingGet } = require('../../utils/setting');

const botStatus = {
    lastPing: null,
    txCount: 0,
    slot: 0
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getBotUser = async (data) => {
    if(data === undefined || data === null) {
        throw new Error('Bot user data is missing.');
    }

    if(typeof data.username !== 'string' || data.username.trim().length === 0) {
        if(typeof data.roblox_username === 'string' && data.roblox_username.trim().length > 0) {
            data.username = data.roblox_username.trim();
        } else if(typeof data.robloxUsername === 'string' && data.robloxUsername.trim().length > 0) {
            data.username = data.robloxUsername.trim();
        }
    }

    if(data.userId !== undefined && typeof data.userId === 'string' && data.userId.trim().length > 0) {
        const userById = await User.findById(data.userId).select('username roblox').lean();
        if(userById !== null) { return userById; }
    }

    if(data.robloxId !== undefined && data.robloxId !== null && String(data.robloxId).trim().length > 0) {
        const userByRobloxId = await User.findOne({ 'roblox.id': String(data.robloxId).trim() }).select('username roblox').lean();
        if(userByRobloxId !== null) { return userByRobloxId; }
    }

    if(data.username !== undefined && typeof data.username === 'string' && data.username.trim().length > 0) {
        const username = data.username.trim();
        const userByUsername = await User.findOne({ username: { $regex: `^${escapeRegExp(username)}$`, $options: 'i' } }).select('username roblox').lean();
        if(userByUsername !== null) { return userByUsername; }

        const userByRobloxId = await User.findOne({ 'roblox.id': username }).select('username roblox').lean();
        if(userByRobloxId !== null) { return userByRobloxId; }
    }

    throw new Error('User not found for bot action.');
};

const formatWithdrawalOffer = (offer) => ({
    _id: offer._id,
    offerId: offer._id,
    type: offer.type,
    amount: offer.amount,
    state: offer.state,
    createdAt: offer.createdAt,
    updatedAt: offer.updatedAt,
    username: offer.user.username,
    items: offer.data && Array.isArray(offer.data.items) ? offer.data.items : [],
    user: {
        _id: offer.user._id,
        username: offer.user.username,
        robloxId: offer.user.roblox && offer.user.roblox.id ? String(offer.user.roblox.id) : null
    }
});

module.exports = (io) => {
    router.post('/ps99/deposit/quote', authorizeBot, async(req, res) => {
        try {
            await getBotUser(req.body);
        } catch(err) {
            const statusCode = err.message === 'User not found for bot action.' ? 404 : 500;
            return res.status(statusCode).json({ success: false, error: { type: 'error', message: err.message } });
        }

        try {
            const quote = calculatePs99Deposit(req.body.items, req.body.amount);
            return res.status(200).json({
                success: true,
                eligible: true,
                gems: quote.gems,
                amount: quote.amount
            });
        } catch(err) {
            return res.status(400).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    router.get('/ps99/trade', authorizeBot, async(req, res) => {
        const robloxId = typeof req.query.roblox_id === 'string' ? req.query.roblox_id.trim() : '';
        if(!/^\d+$/.test(robloxId)) {
            return res.status(400).json({ success: false, error: { type: 'error', message: 'A valid Roblox user id is required.' } });
        }

        try {
            const user = await User.findOne({ 'roblox.id': robloxId }).select('username roblox.id').lean();
            if(user === null) {
                return res.status(200).json({ success: true, registered: false, method: 'USER_NOT_FOUND', withdrawal: null });
            }

            const offer = await RobuxOffer.findOne({
                type: 'ps99-withdraw',
                state: 'created',
                user: user._id
            }).sort({ createdAt: 1 }).populate({ path: 'user', select: 'username roblox.id' }).lean();

            return res.status(200).json({
                success: true,
                registered: true,
                method: offer ? 'Withdraw' : 'Deposit',
                withdrawal: offer ? formatWithdrawalOffer(offer) : null
            });
        } catch(err) {
            return res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    router.get('/pending-withdrawals', authorizeBot, async(req, res) => {
        try {
            const offersDatabase = await RobuxOffer.find({ type: { $in: ['ps99-withdraw', 'gag2-withdraw'] }, state: 'created' }).sort({ createdAt: 1 }).populate({ path: 'user', select: 'username roblox.id' }).lean();
            return res.status(200).json({ success: true, withdrawals: offersDatabase.map(formatWithdrawalOffer) });
        } catch(err) {
            return res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    const handleBotPing = async(req, res) => {
        botStatus.lastPing = new Date().getTime();
        return res.status(200).json({
            success: true,
            time: new Date().toISOString(),
            slot: botStatus.slot || 0,
            tx_count: botStatus.txCount || 0
        });
    };

    router.get('/ps99/ping', authorizeBot, handleBotPing);
    router.post('/ps99/ping', authorizeBot, handleBotPing);

    router.get('/gag/accounts', async(req, res) => {
        try {
            const botUsers = await User.find({ bot: true, 'roblox.id': { $exists: true, $ne: null } }).select('username roblox.id avatar').lean();
            const online = botStatus.lastPing !== null && new Date().getTime() - botStatus.lastPing < 1000 * 60;
            const accounts = botUsers.map((bot) => ({
                _id: bot._id,
                username: bot.username,
                robloxId: bot.roblox.id,
                avatar: bot.avatar,
                online: online
            }));

            return res.status(200).json({ success: true, accounts });
        } catch(err) {
            return res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    router.get('/ps99/next-bot', authorizeBot, async(req, res) => {
        try {
            const excludeSlot = Number(req.query.exclude_slot || 0);
            const botUsers = await User.find({ bot: true, 'roblox.id': { $exists: true, $ne: null } }).select('username roblox.id').lean();
            const bot = botUsers.find((botUser, index) => index !== excludeSlot) || botUsers[0] || null;
            return res.status(200).json({ success: true, bot: bot ? { username: bot.username, robloxId: bot.roblox.id } : null });
        } catch(err) {
            return res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    router.post('/ps99/tx-complete', authorizeBot, async(req, res) => {
        try {
            if(req.body.username === undefined || typeof req.body.username !== 'string' || req.body.username.trim().length === 0) {
                throw new Error('Bot username is required.');
            }

            botStatus.txCount = (botStatus.txCount || 0) + 1;
            return res.status(200).json({ success: true, tx_count: botStatus.txCount });
        } catch(err) {
            return res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    router.post('/deposit', authorizeBot, async(req, res) => {
        try {
            const userDatabase = await getBotUser(req.body);
            const isPs99Trade = req.body.productId === 'ps99-trade';
            let amount;
            let stockCounts = {};

            if(isPs99Trade) {
                const duplicate = typeof req.body.tradeId === 'string' && req.body.tradeId.trim() !== ''
                    ? await RobuxTransaction.findOne({
                        'deposit.user': userDatabase._id,
                        'data.productId': 'ps99-trade',
                        'data.tradeId': req.body.tradeId
                    }).lean()
                    : null;
                if(duplicate) {
                    return res.status(200).json({ success: true, duplicate: true, transaction: duplicate });
                }

                const quote = calculatePs99Deposit(req.body.items, req.body.amount);
                amount = quote.amount;
                stockCounts = quote.stockCounts;
            } else {
                const items = Array.isArray(req.body.items) ? req.body.items : [];
                let totalTokens = 0;

                for(const item of items) {
                    if(item === null || typeof item !== 'object') {
                        throw new Error('Deposit items are invalid.');
                    }
                    const count = Number(item.qty || item.count || 1);
                    const itemTokens = getBotItemTokenValue(item);
                    if(!Number.isInteger(count) || count <= 0 || itemTokens === null || itemTokens <= 0) {
                        throw new Error(`Deposit item is invalid: ${item.name || item.uniqueId || 'unknown'}`);
                    }
                    totalTokens += itemTokens * count;
                }

                const directAmount = req.body.amount;
                if(directAmount !== undefined && (typeof directAmount !== 'number' || Number.isSafeInteger(directAmount) !== true || directAmount < 0)) {
                    throw new Error('Deposit amount is invalid.');
                }
                amount = Math.floor(totalTokens * 1000) + (directAmount || 0);
                if(amount <= 0) {
                    throw new Error('Deposit amount is invalid.');
                }
            }

            const stockIds = Object.keys(stockCounts);
            const stockIncrement = {};
            for(const id of stockIds) {
                stockIncrement[`limited.allowedPetCounts.${id}`] = stockCounts[id];
            }

            let updatedSettings = null;
            let transactionDatabase = null;
            let updatedUser = null;
            try {
                if(stockIds.length > 0) {
                    updatedSettings = await Setting.findOneAndUpdate({}, {
                        $inc: stockIncrement,
                        $addToSet: { 'limited.allowedPets': { $each: stockIds } }
                    }, { new: true }).select('general chat games robux limited steam crypto gift credit').lean();
                    if(!updatedSettings) {
                        throw new Error('PS99 withdrawal stock could not be updated.');
                    }
                }

                transactionDatabase = await RobuxTransaction.create({
                    amount,
                    data: {
                        productId: typeof req.body.productId === 'string' ? req.body.productId : undefined,
                        tradeId: typeof req.body.tradeId === 'string' ? req.body.tradeId : undefined
                    },
                    deposit: { user: userDatabase._id },
                    state: 'completed'
                });

                updatedUser = await User.findByIdAndUpdate(userDatabase._id, {
                    $inc: {
                        balance: amount,
                        'stats.deposit': amount,
                        'limits.betToWithdraw': amount
                    },
                    updatedAt: new Date().getTime()
                }, { new: true }).select('balance xp stats rakeback mute ban verifiedAt updatedAt').lean();
                if(!updatedUser) {
                    throw new Error('Deposit user could not be updated.');
                }
            } catch(err) {
                const rollbackErrors = [];
                if(transactionDatabase) {
                    try {
                        await RobuxTransaction.deleteOne({ _id: transactionDatabase._id });
                    } catch(rollbackError) {
                        rollbackErrors.push(`transaction rollback failed: ${rollbackError.message}`);
                    }
                }
                if(updatedSettings) {
                    try {
                        const rollbackIncrement = {};
                        for(const id of stockIds) {
                            rollbackIncrement[`limited.allowedPetCounts.${id}`] = -stockCounts[id];
                        }
                        await Setting.findOneAndUpdate({}, { $inc: rollbackIncrement }, { new: true });
                    } catch(rollbackError) {
                        rollbackErrors.push(`stock rollback failed: ${rollbackError.message}`);
                    }
                }
                if(rollbackErrors.length > 0) {
                    throw new Error(`${err.message}; ${rollbackErrors.join('; ')}`);
                }
                throw err;
            }

            if(updatedSettings) {
                const currentSettings = settingGet();
                currentSettings.limited.allowedPets = updatedSettings.limited.allowedPets || [];
                currentSettings.limited.allowedPetCounts = updatedSettings.limited.allowedPetCounts || {};
                if(io !== undefined && io.of !== undefined) {
                    io.of('/general').emit('settings', { settings: updatedSettings });
                }
            }

            try {
                await Report.findOneAndUpdate({ createdAt: new Date().toISOString().slice(0, 10) }, {
                    $inc: {
                        'stats.total.deposit': amount,
                        'stats.robux.deposit': amount
                    }
                }, { upsert: true });
            } catch(err) {
                console.error('Failed to update bot deposit report:', err.message);
            }

            if(io !== undefined && io.of !== undefined) {
                io.of('/general').to(updatedUser._id.toString()).emit('user', { user: updatedUser });
            }

            return res.status(200).json({ success: true, transaction: transactionDatabase.toObject(), user: updatedUser });
        } catch(err) {
            return res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    return router;
};
