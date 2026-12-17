const validator = require('validator');

const adminCheckSendSettingValueData = (data) => {
    if(data === undefined || data === null) {
        throw new Error('Something went wrong. Please try again in a few seconds.');
    } else if(data.setting === undefined || data.setting === null || typeof data.setting !== 'string' || data.setting.length >= 100 || validator.isAlphanumeric(data.setting, 'en-US', { ignore: '.' }) !== true) {
        throw new Error('Your entered setting is invalid.');
    } else if(data.value === undefined || data.value === null) {
        throw new Error('Your entered value is invalid.');
    } else {
        if(data.setting === 'general.rain.durationSeconds') {
            if(typeof data.value !== 'number' || Number.isInteger(data.value) !== true || data.value < 1 || data.value > 3600) {
                throw new Error('Rain duration must be from 1 second to 60 minutes.');
            }
            return;
        }

        if(data.setting === 'general.rain.duration') {
            if(typeof data.value !== 'number' || Number.isInteger(data.value) !== true || data.value < 1 || data.value > 60) {
                throw new Error('Rain duration must be a whole number from 1 to 60 minutes.');
            }
            return;
        }

        // Allow special non-boolean settings
        if(data.setting === 'general.reward.multiplier' && typeof data.value === 'string') { return; }
        if(data.setting === 'chat.mode' && typeof data.value === 'string') { return; }
        if(data.setting === 'chat.artificialUsers') {
            if(typeof data.value !== 'number' || Number.isInteger(data.value) !== true || data.value < 0 || data.value > 100000) {
                throw new Error('Artificial users must be a whole number from 0 to 100000.');
            }
            return;
        }
        if(data.setting === 'limited.allowedPets' && Array.isArray(data.value) === true) { return; }
        if(data.setting === 'limited.allowedPetCounts' && (typeof data.value === 'object' && data.value !== null)) { return; }

        // Default boolean check for other settings
        if(typeof data.value !== 'boolean') {
            throw new Error('Your entered value is invalid.');
        }
    }
}

module.exports = {
    adminCheckSendSettingValueData
}
