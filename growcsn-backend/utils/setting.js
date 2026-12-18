// Load database models
const Setting = require('../database/models/Setting');

// Setting variables
let settings = null;

const settingInitDatabase = async () => {
    try {
        settings = await Setting.findOne({}).select('general chat games robux limited steam crypto gift credit').lean();

        if (settings === undefined || settings === null) {
            settings = await Setting.create({
                general: {
                    'maintenance.enabled': false,
                    ui: {
                        new: { enabled: false }
                    },
                    'rain.enabled': false,
                    'rain.duration': 2,
                    'rain.durationSeconds': 120,
                    'leaderboard.enabled': false,
                    'tip.enabled': false,
                    'affiliate.enabled': false,
                    'reward.multiplier': 1
                },
                chat: {
                    mode: 'normal',
                    enabled: false,
                    artificialUsers: 0,
                    rooms: {
                        'en.enabled': true,
                        'tr.enabled': true,
                        'de.enabled': true,
                        'es.enabled': true,
                        'beg.enabled': true,
                        'whale.enabled': true
                    }
                },
                games: {
                    'crash.enabled': true,
                    'roll.enabled': true,
                    'blackjack.enabled': true,
                    'duels.enabled': true,
                    'mines.enabled': true,
                    'dice.enabled': true,
                    'towers.enabled': true,
                    'unbox.enabled': true,
                    'battles.enabled': true,
                    'upgrader.enabled': true
                },
                robux: {
                    'deposit.enabled': false,
                    'withdraw.enabled': false
                },
                limited: {
                    'deposit.enabled': false,
                    'withdraw.enabled': false,
                    'allowedPets': [],
                    'allowedPetCounts': {}
                },
                steam: {
                    'deposit.enabled': false,
                    'withdraw.enabled': false
                },
                crypto: {
                    'deposit.enabled': false,
                    'withdraw.enabled': false
                },
                gift: {
                    'deposit.enabled': false,
                    'withdraw.enabled': false
                },
                credit: {
                    'deposit.enabled': false,
                    'withdraw.enabled': false
                }
            });
            settings = settings.toObject();
        }

        if (settings.games.dice === undefined) {
            settings.games.dice = { enabled: true };
            await Setting.updateOne({ _id: settings._id }, { $set: { 'games.dice.enabled': true } });
        }

        if(settings.chat.artificialUsers === undefined || settings.chat.artificialUsers === null) {
            settings.chat.artificialUsers = 0;
            await Setting.updateOne({ _id: settings._id }, { $set: { 'chat.artificialUsers': 0 } });
        }
        if(settings.general.ui === undefined || settings.general.ui.new === undefined || settings.general.ui.new.enabled === undefined) {
            await Setting.updateOne({ _id: settings._id }, { $set: { 'general.ui.new.enabled': false } });
            if(settings.general.ui === undefined) {
                settings.general.ui = {};
            }
            if(settings.general.ui.new === undefined) {
                settings.general.ui.new = {};
            }
            settings.general.ui.new.enabled = false;
        }
        if (settings.general.rain.duration === undefined || settings.general.rain.duration === null) {
            settings.general.rain.duration = 2;
        }

        if (settings.general.rain.durationSeconds === undefined || settings.general.rain.durationSeconds === null) {
            const legacyDuration = Number(settings.general.rain.duration);
            const durationSeconds = Number.isInteger(legacyDuration) && legacyDuration >= 1 && legacyDuration <= 60
                ? legacyDuration * 60
                : 120;
            settings.general.rain.durationSeconds = durationSeconds;
            if(settings._id !== undefined) {
                await Setting.updateOne({ _id: settings._id }, { $set: { 'general.rain.durationSeconds': durationSeconds } });
            }
        }

        delete settings._id;
        return settings;
    } catch (err) {
        console.error(`Error: ${err.message}`);
        process.exit(1);
    }
}

const settingCheck = (user, value) => {
    if (settings.general.maintenance.enabled === true && (user === null || user.rank !== 'admin')) {
        throw new Error('Site is in maintenance! Please try again later.');
    } else if (value !== undefined && value.split('.').reduce((o, i) => o[i], settings) === false && (user === null || user.rank !== 'admin')) {
        throw new Error('The action you’ve requested is currently unavailable.');
    }
}

const settingGet = () => {
    return settings;
}

const settingSetValue = (setting, value) => {
    return new Promise(async(resolve, reject) => {
        settings = await Setting.findOneAndUpdate({}, {
            [setting]: value
        }, { new: true }).select('general chat games robux limited steam crypto gift credit').lean();
        delete settings._id;

        resolve(settings);
    });
}

module.exports = {
    settingInitDatabase,
    settingCheck,
    settingGet,
    settingSetValue
}
