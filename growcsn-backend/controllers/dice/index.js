const User = require('../../database/models/User');
const UserSeed = require('../../database/models/UserSeed');
const DiceGame = require('../../database/models/DiceGame');
const Leaderboard = require('../../database/models/Leaderboard');
const Rain = require('../../database/models/Rain');

const { socketRemoveAntiSpam } = require('../../utils/socket');
const { settingGet } = require('../../utils/setting');
const {
    diceGetMultiplier,
    diceGetPayout,
    diceGetOutcome,
    diceCheckSendBetData,
    diceCheckSendBetUser
} = require('../../utils/dice');
const {
    generalUserGetRakeback,
    generalUserGetFormated
} = require('../../utils/general/user');
const { generalAddBetsList } = require('../general/bets');

const diceSendBetSocket = async(io, socket, user, data, callback) => {
    try {
        diceCheckSendBetData(data);
        diceCheckSendBetUser(data, user);

        const amount = Math.floor(Number(data.amount));
        const selectedFaces = data.selectedFaces.slice().sort((a, b) => a - b);
        const payoutMultiplier = diceGetMultiplier(selectedFaces.length);
        const seedDatabase = await UserSeed.findOne({ user: user._id, state: 'active' })
            .select('seedClient seedServer hash nonce user state');

        if(seedDatabase === null) {
            throw new Error('You need to generate a server seed first.');
        }

        const outcome = diceGetOutcome(seedDatabase.seedServer, seedDatabase.nonce, seedDatabase.seedClient);
        const amountPayout = selectedFaces.includes(outcome) ? diceGetPayout(amount, payoutMultiplier) : 0;
        const multiplier = amountPayout > 0 ? Math.floor(amountPayout / amount * 100) : 0;
        const settings = settingGet();
        const rakeback = generalUserGetRakeback(user);
        const amountRakeback = user.limits.blockSponsor !== true
            ? Math.floor(amount * rakeback.percentage * settings.general.reward.multiplier)
            : 0;
        const amountAffiliate = user.affiliates.referrer !== undefined && user.limits.blockSponsor !== true
            ? Math.floor(amount * 0.005)
            : 0;
        const amountLimits = amountPayout === 0 || multiplier >= 125 ? amount : amountPayout;
        const leaderboardDatabase = await Leaderboard.findOne({ state: 'running' }).select('state').lean();
        const gameDatabase = new DiceGame({
            amount,
            payout: amountPayout,
            multiplier,
            selectedFaces,
            outcome,
            fair: { seed: seedDatabase._id, nonce: seedDatabase.nonce },
            user: user._id,
            state: 'completed'
        });

        const userUpdate = await User.findOneAndUpdate(
            { _id: user._id, balance: { $gte: amount } },
            {
                $inc: {
                    balance: amountPayout - amount,
                    xp: user.limits.blockSponsor !== true ? Math.floor(amount * settings.general.reward.multiplier) : 0,
                    'stats.bet': amount,
                    'stats.won': amountPayout,
                    'leaderboard.points': leaderboardDatabase !== null && user.limits.blockSponsor !== true && user.limits.blockLeaderboard !== true ? amount : 0,
                    'affiliates.generated': amountAffiliate,
                    'rakeback.earned': amountRakeback,
                    'rakeback.available': amountRakeback,
                    'limits.betToWithdraw': Math.floor(user.limits.betToWithdraw - amountLimits) <= 0 ? -user.limits.betToWithdraw : -amountLimits,
                    'limits.betToRain': Math.floor(user.limits.betToRain - amountLimits) <= 0 ? -user.limits.betToRain : -amountLimits
                },
                updatedAt: new Date().getTime()
            },
            { new: true }
        ).select('balance xp stats rakeback mute ban verifiedAt updatedAt').lean();

        if(userUpdate === null) {
            throw new Error('You don’t have enough balance for this action.');
        }

        const promises = [
            UserSeed.findByIdAndUpdate(seedDatabase._id, { $inc: { nonce: 1 } }),
            gameDatabase.save()
        ];

        if(user.affiliates.referrer !== undefined && amountAffiliate > 0) {
            promises.push(User.findByIdAndUpdate(user.affiliates.referrer, {
                $inc: {
                    'affiliates.earned': amountAffiliate,
                    'affiliates.available': amountAffiliate
                },
                updatedAt: new Date().getTime()
            }));
        }

        if(user.limits.blockSponsor !== true) {
            promises.push(Rain.findOneAndUpdate(
                { type: 'site', $or: [{ state: 'created' }, { state: 'pending' }, { state: 'running' }] },
                { $inc: { amount: Math.floor(amount * 0.001) } },
                { new: true }
            ).select('amount participants type state updatedAt').lean());
        }

        const results = await Promise.all(promises);

        const savedGame = await DiceGame.findById(results[1]._id)
            .select('amount payout multiplier selectedFaces outcome fair user state updatedAt createdAt')
            .populate({ path: 'fair.seed', select: 'seedClient hash state' })
            .lean();

        if(savedGame === null) {
            throw new Error('Your dice result could not be saved. Please try again.');
        }

        io.of('/general').to(user._id.toString()).emit('user', { user: userUpdate });
        if(user.limits.blockSponsor !== true && results[results.length - 1] !== null) {
            io.of('/general').emit('rain', { rain: results[results.length - 1] });
        }

        generalAddBetsList(io, { ...savedGame, user: generalUserGetFormated(user), method: 'dice' });
        callback({ success: true, user: userUpdate, game: savedGame });
        socketRemoveAntiSpam(user._id);
    } catch(err) {
        socketRemoveAntiSpam(socket.decoded._id);
        callback({ success: false, error: { type: 'error', message: err.message } });
    }
}

module.exports = { diceSendBetSocket }
