const mongoose = require('mongoose');

// Load database models
const User = require('../../../database/models/User');
const Rain = require('../../../database/models/Rain');
const RobuxTransaction = require('../../../database/models/RobuxTransaction');
const SteamTransaction = require('../../../database/models/SteamTransaction');
const LimitedTransaction = require('../../../database/models/LimitedTransaction');
const CryptoTransaction = require('../../../database/models/CryptoTransaction');
const GiftTransaction = require('../../../database/models/GiftTransaction');
const CreditTransaction = require('../../../database/models/CreditTransaction');
const BalanceTransaction = require('../../../database/models/BalanceTransaction');

// Load utils
const {
    socketRemoveAntiSpam
} = require('../../../utils/socket');
const {
    settingGet
} = require('../../../utils/setting');
const {
    generalCheckSendRainCreateData,
    generalCheckSendRainCreateRain,
    generalCheckSendRainCreateUser,
    generalCheckSendRainTipData,
    generalCheckSendRainTipRain,
    generalCheckSendRainTipUser,
    generalCheckSendRainJoinData,
    generalGetRainDurationSeconds,
    generalCheckSendRainJoinRain,
    generalCheckSendRainJoinUser,
    generalCheckSendRainJoinTransactions
} = require('../../../utils/general/rain');
const {
    generalUserGetFormated
} = require('../../../utils/general/user');

// Load controllers
const {
    generalChatAddMessage
} = require('../chat');

// General rain variables
let generalRainSite = null;
let generalRainActive = null;
let generalRainCreateBlock = [];
const generalRainCompleteTimers = new Map();
const generalRainStartTimers = new Map();
const generalRainCycleSeconds = 30 * 60;
const generalRainSiteAmount = 10000000000;

const generalGetRains = () => {
    return new Promise(async(resolve, reject) => {
        try {
            // Get current site rain and if available active rain from database
            let dataDatabase = await Promise.all([
                Rain.findOne({ type: 'site', $or: [{ state: 'created' }, { state: 'pending' }, { state: 'running' }] }).select('amount participants type state duration durationSeconds updatedAt').lean(),
                Rain.findOne({ state: 'running' }).select('amount participants creator type state duration durationSeconds updatedAt').populate({ path: 'creator', select: 'username avatar rank xp stats anonymous createdAt' }).lean()
            ]);

            // If rain is a user created rain format creater user object
            if(dataDatabase[1] !== null && dataDatabase[1].type === 'user') { 
                dataDatabase[1].creator = generalUserGetFormated(dataDatabase[1].creator); 
            }

            resolve({ site: dataDatabase[0], active: dataDatabase[1] });
        } catch(err) {
            reject(err);
        }
    });
}

const generalSendRainCreateSocket = async(io, socket, user, data, callback) => {
    try {
        // Validate sent data
        generalCheckSendRainCreateData(data);

        // Validate if a user rain is already running
        const rainDatabase = await Rain.findOne({ type: 'user', $or: [{ state: 'created' }, { state: 'pending' }, { state: 'running' }] }).select('type state createdAt').lean();
        generalCheckSendRainCreateRain(rainDatabase, generalRainCreateBlock);

        try {
            // Add user id to create block array
            generalRainCreateBlock.push(user._id.toString());

            // Check if user has enougth balance
            generalCheckSendRainCreateUser(data, user);

            // Get user tip amount
            const amount = Math.floor(data.amount);

            // Update user, create new rain and balance transaction in the database
            let dataDatabase = await Promise.all([
                User.findByIdAndUpdate(user._id, {
                    $inc: {
                        balance: -amount
                    },
                    updatedAt: new Date().getTime()
                }, { new: true }).select('balance xp stats rakeback mute ban verifiedAt updatedAt').lean(),
                Rain.create({
                    amount: amount,
                    creator: user._id,
                    type: 'user',
                    state: 'created'
                }),
                BalanceTransaction.create({
                    amount: -amount,
                    type: 'rainCreate',
                    user: user._id,
                    state: 'completed'
                })
            ]);

            // Convert rain object to json object
            dataDatabase[1] = dataDatabase[1].toObject();

            // Send updated user to frontend
            io.of('/general').to(user._id.toString()).emit('user', { user: dataDatabase[0] });

            // Call rain start function
            generalRainStart(io, dataDatabase[1]);

            callback({ success: true });

            // Remove user id from create block array
            generalRainCreateBlock.splice(generalRainCreateBlock.indexOf(user._id.toString()), 1);

            socketRemoveAntiSpam(user._id);
        } catch(err) {
            generalRainCreateBlock.splice(generalRainCreateBlock.indexOf(user._id.toString()), 1);
            socketRemoveAntiSpam(socket.decoded._id);
            callback({ success: false, error: { type: 'error', message: err.message } });
        }
    } catch(err) {
        socketRemoveAntiSpam(socket.decoded._id);
        callback({ success: false, error: { type: 'error', message: err.message } });
    }
}

const generalSendRainTipSocket = async(io, socket, user, data, callback) => {
    try {
        // Validate sent data
        generalCheckSendRainTipData(data);

        // Validate if rain is available
        const rainDatabase = await Rain.findOne({ type: 'site', $or: [{ state: 'created' }, { state: 'pending' }, { state: 'running' }] }).select('type state').lean();
        generalCheckSendRainTipRain(rainDatabase);

        // Validate user
        generalCheckSendRainTipUser(data, user);

        // Get user tip amount
        const amount = Math.floor(data.amount);

        // Update user, rain and create new balance transaction in the database
        let dataDatabase = await Promise.all([
            User.findByIdAndUpdate(user._id, {
                $inc: {
                    balance: -amount
                },
                updatedAt: new Date().getTime()
            }, { new: true }).select('balance xp stats rakeback mute ban verifiedAt updatedAt').lean(),
            Rain.findByIdAndUpdate(rainDatabase._id, {
                $inc: {
                    amount: amount
                }
            }, { new: true }).select('amount participants type state updatedAt').lean(),
            BalanceTransaction.create({
                amount: -amount,
                type: 'rainTip',
                user: user._id,
                state: 'completed'
            })
        ]);

        // Convert transaction object to json object
        dataDatabase[2] = dataDatabase[2].toObject();

        // Add user properties to transaction object
        dataDatabase[2].user = { _id: user._id, username: user.username };

        // Send updated user to frontend
        io.of('/general').to(user._id.toString()).emit('user', { user: dataDatabase[0] });

        // Send updated rain to frontend
        io.of('/general').emit('rain', { rain: dataDatabase[1] });

        // Create rain message object
        const message = {
            transaction: dataDatabase[2],
            type: 'rainTip'
        };

        // Add message to specific chat room/s and send to frontend
        generalChatAddMessage(io, message);

        callback({ success: true });

        socketRemoveAntiSpam(user._id);
    } catch(err) {
        socketRemoveAntiSpam(socket.decoded._id);
        callback({ success: false, error: { type: 'error', message: err.message } });
    }
}

const generalSendRainJoinSocket = async(io, socket, user, data, callback) => {
    try {
        // Validate sent data
        generalCheckSendRainJoinData(data);

        // Execute promises arrays
        let dataDatabase = await Promise.all([
            Rain.findOne({ state: 'running' }).select('participants type state duration durationSeconds updatedAt').lean(),
            Rain.find({ 'participants.user': user._id, state: 'completed', updatedAt: { $gte: new Date(new Date().getTime() - 1000 * 60 * 60 * 24) } }).select('participants type state updatedAt').lean()
        ]);

        // Get page settings
        const settings = settingGet();

        // Validate if rain is available and user not joined already
        generalCheckSendRainJoinRain(user, dataDatabase[0], settings);

        // Validate joining user
        generalCheckSendRainJoinUser(user, dataDatabase[0], dataDatabase[1]);

        // Validate user deposit amount in the two weeks if rain is site rain
        if(dataDatabase[0].type === 'site') {
            const transactionsDatabase = await Promise.all([
                RobuxTransaction.find({ 'deposit.user': user._id, state: 'completed', createdAt: { $gte: (new Date().getTime() - (1000 * 60 * 60 * 24 * 14)) } }).select('amount deposit state createdAt').lean(),
                LimitedTransaction.find({ 'deposit.user': user._id, state: 'completed', createdAt: { $gte: (new Date().getTime() - (1000 * 60 * 60 * 24 * 14)) } }).select('amount deposit state createdAt').lean(),
                SteamTransaction.find({ 'deposit.user': user._id, state: 'completed', createdAt: { $gte: (new Date().getTime() - (1000 * 60 * 60 * 24 * 14)) } }).select('amount deposit state createdAt').lean(),
                CryptoTransaction.find({ type: 'deposit', user: user._id, state: 'completed', createdAt: { $gte: (new Date().getTime() - (1000 * 60 * 60 * 24 * 14)) } }).select('amount type user state createdAt').lean(),
                GiftTransaction.find({ type: 'deposit', user: user._id, state: 'completed', createdAt: { $gte: (new Date().getTime() - (1000 * 60 * 60 * 24 * 14)) } }).select('amount type user state createdAt').lean(),
                CreditTransaction.find({ type: 'deposit', user: user._id, state: 'completed', createdAt: { $gte: (new Date().getTime() - (1000 * 60 * 60 * 24 * 14)) } }).select('amount type user state createdAt').lean()
            ]);
            generalCheckSendRainJoinTransactions([...transactionsDatabase[0], ...transactionsDatabase[1], ...transactionsDatabase[2], ...transactionsDatabase[3], ...transactionsDatabase[4], ...transactionsDatabase[5]]);
        }

        // Update rain in database
        dataDatabase[0] = await Rain.findByIdAndUpdate(dataDatabase[0]._id, {
            $push: { participants: { user: user._id } }
        }, { new: true }).select('amount participants creator type state updatedAt').populate({ path: 'creator', select: 'username' }).lean()

        // Send updated rain to frontend
        io.of('/general').emit('rain', { rain: dataDatabase[0] });

        callback({ success: true });

        socketRemoveAntiSpam(user._id);
    } catch(err) {
        socketRemoveAntiSpam(socket.decoded._id);
        callback({ success: false, error: { type: 'error', message: err.message } });
    }
}

const generalRainScheduleStart = (io, rain, delay) => {
    const rainId = rain._id.toString();
    const scheduled = generalRainStartTimers.get(rainId);

    if(scheduled !== undefined) {
        clearTimeout(scheduled.timer);
    }

    const timer = setTimeout(() => {
        const current = generalRainStartTimers.get(rainId);
        if(current === undefined || current.timer !== timer) { return; }

        generalRainStartTimers.delete(rainId);
        generalRainStart(io, rain);
    }, Math.max(0, delay));

    generalRainStartTimers.set(rainId, { timer: timer, rain: rain, state: rain.state });
}

const generalRainScheduleComplete = (io, rain, durationSeconds) => {
    const rainId = rain._id.toString();
    const scheduled = generalRainCompleteTimers.get(rainId);

    if(scheduled !== undefined) {
        clearTimeout(scheduled);
    }

    const timer = setTimeout(() => {
        if(generalRainCompleteTimers.get(rainId) !== timer) { return; }

        generalRainCompleteTimers.delete(rainId);
        generalRainComplete(io, rain);
    }, 1000 * durationSeconds);

    generalRainCompleteTimers.set(rainId, timer);
}

const generalRainUpdateDuration = async(io, durationSeconds) => {
    if(Number.isInteger(durationSeconds) !== true || durationSeconds < 1 || durationSeconds > 3600) {
        throw new Error('Rain duration must be from 1 second to 60 minutes.');
    }

    let rainDatabase = await Rain.findOneAndUpdate({ state: 'running' }, {
        durationSeconds: durationSeconds,
        updatedAt: new Date().getTime()
    }, { new: true }).select('amount participants creator type state duration durationSeconds updatedAt').populate({
        path: 'creator', select: 'username avatar rank xp stats anonymous createdAt'
    }).lean();

    if(rainDatabase === null) {
        const siteRain = await Rain.findOne({ type: 'site', state: 'created' })
            .select('amount participants type state duration durationSeconds updatedAt')
            .lean();

        if(siteRain === null) {
            return false;
        }

        const updatedSiteRain = await Rain.findByIdAndUpdate(siteRain._id, {
            durationSeconds: durationSeconds,
            updatedAt: new Date().getTime()
        }, { new: true }).select('amount participants type state duration durationSeconds updatedAt').lean();

        if(updatedSiteRain === null) {
            return false;
        }

        generalRainScheduleStart(io, updatedSiteRain, 1000 * durationSeconds);
        io.of('/general').emit('rain', { rain: updatedSiteRain });
        return true;
    }

    if(rainDatabase.type === 'user') {
        rainDatabase.creator = generalUserGetFormated(rainDatabase.creator);
    }

    generalRainScheduleComplete(io, rainDatabase, durationSeconds);

    for(const scheduled of generalRainStartTimers.values()) {
        if(scheduled.state === 'pending') {
            generalRainScheduleStart(io, scheduled.rain, (durationSeconds * 1000) + 1000);
        }
    }

    io.of('/general').emit('rain', { rain: rainDatabase });
    return true;
}

const generalRainStart = async(io, rain) => {
    try {
        // Get running rain from database if available
        let rainDatabase = await Rain.findOne({ state: 'running' }).select('state duration durationSeconds updatedAt').lean();

        if(rainDatabase !== null) {
            const durationSeconds = generalGetRainDurationSeconds(rainDatabase, settingGet());
            // Get delay time until active rain is completed
            const delay = (new Date(rainDatabase.updatedAt).getTime() + 1000 + 1000 * durationSeconds) - new Date().getTime();

            // Update rain in database
            rainDatabase = await Rain.findByIdAndUpdate(rain._id, {
                state: 'pending',
                updatedAt: new Date().getTime()
            }, { new: true }).select('amount participants creator type state updatedAt').lean();

            // Call rain start function after the current active rain is completed
            generalRainScheduleStart(io, rainDatabase, delay);
        } else {
            // Update rain in database
            const durationSeconds = generalGetRainDurationSeconds(null, settingGet());
            rainDatabase = await Rain.findByIdAndUpdate(rain._id, {
                state: 'running',
                durationSeconds: durationSeconds,
                updatedAt: new Date().getTime()
            }, { new: true }).select('amount participants creator type state duration durationSeconds updatedAt').populate({ 
                path: 'creator', select: 'username avatar rank stats anonymous createdAt' 
            }).lean();

            // If rain is a user created rain format creater user object
            if(rainDatabase.type === 'user') { rainDatabase.creator = generalUserGetFormated(rainDatabase.creator); }

            // Call rain complete function after the configured duration
            generalRainScheduleComplete(io, rainDatabase, durationSeconds);
        }

        // Send updated rain to frontend
        io.of('/general').emit('rain', { rain: rainDatabase });
    } catch(err) {
        console.error(err);
    }
}

const generalRainComplete = async(io, rain) => {
    try {
        // Get rain from database
        let rainDatabase = await Rain.findById(rain._id).select('amount participants creator type state duration durationSeconds updatedAt').populate({ 
            path: 'participants', populate: { path: 'user', select: 'balance xp stats rakeback ips mute ban' } 
        }).lean();

        if(rainDatabase === null || rainDatabase.state !== 'running') {
            return;
        }

        const remainingTime = new Date(rainDatabase.updatedAt).getTime()
            + (1000 * generalGetRainDurationSeconds(rainDatabase, settingGet()))
            - new Date().getTime();

        if(remainingTime > 0) {
            generalRainScheduleComplete(io, rainDatabase, Math.ceil(remainingTime / 1000));
            return;
        }

        // Get total combined participants xp
        const totalXp = rainDatabase.participants.reduce((a, b) => a + b.user.xp, 0);

        // Create payout addresses array
        let payoutAddresses = [];

        // Create promise arrays
        let promisesUsers = []
        let promisesTransactions = [];

        for(const participant of rainDatabase.participants) {
            // Get user payout amount
            let payout = Math.floor(Math.floor(rainDatabase.amount / 2) / rainDatabase.participants.length);
            payout = payout + Math.floor(Math.floor(rainDatabase.amount / 2) * (participant.user.xp / totalXp));

            if(payoutAddresses.includes(participant.user.ips[0].address) !== true && isNaN(payout) === false && payout >= 10) {
                // Add user ip to payout addresses array
                payoutAddresses.push(participant.user.ips[0].address);

                // Add update user query to user promises array
                promisesUsers.push(
                    User.findByIdAndUpdate(participant.user._id, {
                        $inc: {
                            balance: payout,
                            'limits.betToWithdraw': payout,
                            'limits.betToRain': payout
                        },
                        updatedAt: new Date().getTime()
                    }, { new: true }).select('balance xp stats rakeback mute ban verifiedAt updatedAt').lean()
                );

                // Add create balance transaction query to transaction promises array
                promisesTransactions.push(
                    BalanceTransaction.create({
                        amount: payout,
                        type: 'rainPayout',
                        user: participant.user._id,
                        state: 'completed'
                    })
                );
            }
        }

        // Update old rain and execute querys from promise array in database
        let dataDatabase = await Promise.all([
            Rain.findByIdAndUpdate(rainDatabase._id, { state: 'completed', updatedAt: new Date().getTime() }, { new: true }).select('amount participants state updatedAt').lean(),
            ...promisesUsers,
            ...promisesTransactions
        ]);

        // Send updated users to frontend
        for(const user of dataDatabase.slice(1, promisesUsers.length + 1)) { io.of('/general').to(user._id.toString()).emit('user', { user: user }); }

        // Send balance transactions to frontend
        for(const transaction of dataDatabase.slice(promisesUsers.length + 1)) { io.of('/general').to(transaction.user._id.toString()).emit('rainPayout', { transaction: transaction }); }

        // Create rain message object
        const message = {
            rain: dataDatabase[0],
            type: 'rainCompleted'
        };

        // Add message to specific chat room/s and send to frontend
        generalChatAddMessage(io, message);

        if(rain.type === 'site') {
            // Create new site rain in database
            rainDatabase = await Rain.create({
                amount: generalRainSiteAmount,
                type: 'site',
                state: 'created'
            });

            // Convert rain object to json object
            rainDatabase = rainDatabase.toObject();

            // Send new rain to frontend
            io.of('/general').emit('rain', { rain: rainDatabase });

            // Keep the site rain cycle at 30 minutes, including the active duration.
            const durationSeconds = generalGetRainDurationSeconds(rain, settingGet());
            generalRainScheduleStart(io, rainDatabase, 1000 * Math.max(0, generalRainCycleSeconds - durationSeconds));
        }
    } catch(err) {
        console.error(err);
    }
}

const generalRainInit = async(io) => {
    try {
        // Get all uncompleted rains
        const rainsDatabase = await Rain.find({ $or: [{ state: 'created' }, { state: 'pending' }, { state: 'running' }] }).select('participants type state createdAt').populate({ path: 'participants', populate: { path: 'user', select: 'balance stats' } }).lean();

        // Cancel all extisting rains
        for(const rain of rainsDatabase) { await Rain.findByIdAndUpdate(rain._id, { state: 'canceled', updatedAt: new Date().getTime() }, {}); }

        // Create new site rain
        let rainDatabase = await Rain.create({
            amount: generalRainSiteAmount,
            type: 'site',
            state: 'created'
        });

        // Convert rain object to js object
        rainDatabase = rainDatabase.toObject();

        const durationSeconds = generalGetRainDurationSeconds(null, settingGet());
        generalRainScheduleStart(io, rainDatabase, 1000 * Math.max(0, generalRainCycleSeconds - durationSeconds));
    } catch(err) {
        console.error(err);
    }
}

module.exports = {
    generalGetRains,
    generalSendRainCreateSocket,
    generalSendRainTipSocket,
    generalSendRainJoinSocket,
    generalRainInit,
    generalRainUpdateDuration
}
