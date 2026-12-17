const validator = require('validator');
const { randomBytes, randomInt, timingSafeEqual } = require('crypto');
const express = require('express');
const router = express.Router();
const robloxBioContainsCode = require('../../../utils/auth/robloxBioVerification');
const isRobloxVerificationTokenActive = require('../../../utils/auth/robloxVerificationToken');

const verificationWords = [
    'amber', 'anchor', 'apple', 'arrow', 'autumn', 'bamboo', 'beacon', 'berry',
    'birch', 'blossom', 'breeze', 'bronze', 'cactus', 'canyon', 'cedar', 'cherry',
    'cobalt', 'comet', 'coral', 'cosmos', 'cricket', 'crystal', 'daisy', 'delta',
    'dragon', 'dream', 'drift', 'eagle', 'ember', 'fern', 'firefly', 'forest',
    'galaxy', 'garden', 'glacier', 'golden', 'harbor', 'hazel', 'honey', 'island',
    'jade', 'juniper', 'kiwi', 'lagoon', 'lavender', 'lemon', 'lilac', 'lotus',
    'maple', 'meadow', 'meteor', 'midnight', 'mint', 'moon', 'moss', 'mountain',
    'nebula', 'nectar', 'ocean', 'olive', 'opal', 'orbit', 'orchid', 'otter',
    'pebble', 'pepper', 'pine', 'planet', 'plum', 'pollen', 'poppy', 'quartz',
    'rabbit', 'rainbow', 'raven', 'river', 'robin', 'rocket', 'rose', 'saffron',
    'sage', 'sapphire', 'seafoam', 'shadow', 'silver', 'sky', 'snowdrop', 'solar',
    'sparrow', 'spruce', 'starlight', 'storm', 'summer', 'sunset', 'thunder',
    'tiger', 'tulip', 'velvet', 'violet', 'willow', 'winter', 'wren'
];

const createVerificationCode = () => {
    const words = Array.from({ length: 6 }, () => verificationWords[randomInt(verificationWords.length)]);
    return `PetStake | ${words.join(' ')}`;
};

// Load database models
const User = require('../../../database/models/User');

// Load middleware
const {
    authorizeUser
} = require('../../../middleware/auth');
const {
    rateLimiterMiddleware,
    rateLimiterStrictMiddleware
} = require('../../../middleware/rateLimiter');

// Load utils
const {
    requestGetProxy
} = require('../../../utils/request');
const {
    authGenerateJwtToken, 
} = require('../../../utils/auth');
const Token = require('../../../database/models/Token');
const {
    authCheckPostRobloxData,
    authCheckPostRobloxUser,
    authCheckPostRobloxTwoStepData,
    authCheckPostRobloxTwoStepUser,
    authCheckPostRobloxCookieData,
    authCheckPostRobloxCookieUser,
    authSetUser,
    authRobloxLookupUserByUsername,
    authRobloxIsGroupMember,
    authRobloxIsJoinRequestPending,
    authRobloxGetProfile,
    authRobloxGetAvatar,
    authRobloxGetIntent,
    authRobloxGetToken,
    authRobloxGetUser,
    authRobloxGetUserAge,
    authRobloxGetServerNonce,
    authGetRobloxSecurityQuestion,
    authGetRobloxGamesData,
    authSendRobloxChallengeContinue,
    authSendRobloxSecurityAnswer,
    authSendRobloxTwoStepVerify,
    authSendRobloxLogin,
    authSendRobloxTwoStepLogin
} = require('../../../utils/auth/roblox');

const ROBLOX_VERIFICATION_GROUP_ID = '35483516';
const ROBLOX_GROUP_REQUEST_TOKEN_TTL_MS = 15 * 60 * 1000;

const secretsMatch = (provided, configured) => {
    if(typeof provided !== 'string' || typeof configured !== 'string' || configured.length === 0) {
        return false;
    }
    const providedBuffer = Buffer.from(provided);
    const configuredBuffer = Buffer.from(configured);
    return providedBuffer.length === configuredBuffer.length && timingSafeEqual(providedBuffer, configuredBuffer);
};

const activeGroupRequest = (record, robloxId, now = Date.now()) => {
    if(!record || String(record.robloxId) !== String(robloxId) || !record.requestDetectedAt) {
        return false;
    }
    const age = now - new Date(record.requestDetectedAt).getTime();
    return Number.isFinite(age) && age >= 0 && age < ROBLOX_GROUP_REQUEST_TOKEN_TTL_MS;
};

module.exports = () => {

    // @desc    Start Roblox bio verification
    // @route   POST /auth/roblox/verify-start
    // @access  Public
    router.post('/verify-start', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            if(req.body.username === undefined || typeof req.body.username !== 'string' || req.body.username.trim().length < 3) {
                throw new Error('Your provided username is invalid.');
            }

            const username = req.body.username.trim();

            // Get user ip address
            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;

            // Get user location country
            const userLocation = req.headers['cf-ipcountry'] || 'XX';

            // Get proxy for user
            let proxyString = null;
            try {
                const proxy = await requestGetProxy(userIp, userLocation);
                proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;
            } catch(err) {
                console.warn('Proxy unavailable, falling back to direct Roblox requests:', err.message);
            }

            const userRoblox = await authRobloxLookupUserByUsername(proxyString, username);
            const userAvatar = await authRobloxGetAvatar(proxyString, userRoblox.id);
            res.status(200).json({
                success: true,
                username: userRoblox.name,
                displayName: userRoblox.displayName || userRoblox.name,
                robloxId: userRoblox.id,
                avatar: userAvatar
            });
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Create a request-only Roblox group verification session
    // @route   POST /auth/roblox/verify-group/start
    // @access  Public
    router.post('/verify-group/start', [rateLimiterMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            if(req.body.username === undefined || typeof req.body.username !== 'string' || req.body.username.trim().length < 3) {
                throw new Error('Your provided username is invalid.');
            }
            if(req.body.robloxId === undefined || !validator.isInt(String(req.body.robloxId), { min: 1 })) {
                throw new Error('The confirmed Roblox account is invalid.');
            }

            const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
            const robloxId = String(req.body.robloxId);
            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
            const userLocation = req.headers['cf-ipcountry'] || 'XX';
            let proxyString = null;
            try {
                const proxy = await requestGetProxy(userIp, userLocation);
                proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;
            } catch(err) {
                console.warn('Proxy unavailable, falling back to direct Roblox requests:', err.message);
            }

            const userRoblox = await authRobloxLookupUserByUsername(proxyString, username);
            if(String(userRoblox.id) !== robloxId) {
                throw new Error('The Roblox account changed. Find the account again and retry.');
            }

            const verificationSession = randomBytes(32).toString('base64url');
            await Token.findOneAndUpdate(
                { type: 'robloxGroupRequest', username: userRoblox.name.toLowerCase(), robloxId },
                {
                    token: verificationSession,
                    username: userRoblox.name.toLowerCase(),
                    robloxId,
                    requestDetectedAt: null,
                    updatedAt: new Date(),
                    createdAt: new Date()
                },
                { upsert: true, new: true }
            );

            res.status(200).json({ success: true, verificationSession });
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Bot reports a detected Roblox group join request without accepting it
    // @route   POST /auth/roblox/verify-group/request-detected
    // @access  Private bot
    router.post('/verify-group/request-detected', [rateLimiterMiddleware], async(req, res) => {
        try {
            const configuredSecret = process.env.ROBLOX_GROUP_VERIFY_SECRET;
            const providedSecret = req.get('x-group-verification-secret') || req.body.secret;
            if(!secretsMatch(providedSecret, configuredSecret)) {
                return res.status(401).json({ success: false, error: 'Invalid bot verification secret.' });
            }
            if(String(req.body.groupId) !== ROBLOX_VERIFICATION_GROUP_ID ||
                req.body.robloxId === undefined ||
                !validator.isInt(String(req.body.robloxId), { min: 1 })) {
                return res.status(400).json({ success: false, error: 'Invalid Roblox group or user ID.' });
            }

            const robloxId = String(req.body.robloxId);
            const updated = await Token.findOneAndUpdate(
                { type: 'robloxGroupRequest', robloxId },
                { requestDetectedAt: new Date(), updatedAt: new Date() },
                { new: true }
            ).lean();

            if(!updated) {
                return res.status(404).json({ success: false, error: 'No active PetStake group verification session for this Roblox account.' });
            }
            res.status(200).json({ success: true });
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Check a request-only Roblox group verification and sign in
    // @route   POST /auth/roblox/verify-group
    // @access  Public
    router.post('/verify-group', [rateLimiterMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            if(req.body.username === undefined || typeof req.body.username !== 'string' || req.body.username.trim().length < 3) {
                throw new Error('Your provided username is invalid.');
            }
            if(req.body.robloxId === undefined || !validator.isInt(String(req.body.robloxId), { min: 1 })) {
                throw new Error('The confirmed Roblox account is invalid.');
            }
            if(req.body.verificationSession === undefined || typeof req.body.verificationSession !== 'string') {
                throw new Error('The group verification session is invalid.');
            }

            const username = req.body.username.trim();
            const robloxId = String(req.body.robloxId);
            const verificationSession = req.body.verificationSession;
            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
            const userLocation = req.headers['cf-ipcountry'] || 'XX';

            let proxyString = null;
            try {
                const proxy = await requestGetProxy(userIp, userLocation);
                proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;
            } catch(err) {
                console.warn('Proxy unavailable, falling back to direct Roblox requests:', err.message);
            }

            const userRoblox = await authRobloxLookupUserByUsername(proxyString, username);
            if(String(userRoblox.id) !== robloxId) {
                throw new Error('The Roblox account changed. Find the account again and retry.');
            }

            const verification = await Token.findOne({
                type: 'robloxGroupRequest',
                username: userRoblox.name.toLowerCase(),
                robloxId,
                token: verificationSession
            }).lean();
            if(!verification) {
                throw new Error('The group verification session is invalid or expired.');
            }
            const openCloudRequestPending = await authRobloxIsJoinRequestPending(proxyString, ROBLOX_VERIFICATION_GROUP_ID, robloxId);
            const requestDetected = openCloudRequestPending === true || activeGroupRequest(verification, robloxId);
            if(!requestDetected) {
                return res.status(200).json({
                    success: false,
                    pending: true,
                    message: 'No detected join request yet. Submit a join request to the group; the verification bot should detect it without accepting it.'
                });
            }

            const userAvatar = await authRobloxGetAvatar(proxyString, userRoblox.id);
            const userAge = await authRobloxGetUserAge(proxyString, userRoblox.id);
            const userDatabase = await authSetUser(proxyString, userIp, '', userRoblox, userAge, userAvatar);
            const accessToken = authGenerateJwtToken(userDatabase._id);
            await Token.findByIdAndDelete(verification._id);

            res.status(200).json({ success: true, token: accessToken, user: userDatabase });
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Create a phrase after the user confirms their Roblox account
    // @route   POST /auth/roblox/verify-code
    // @access  Public
    router.post('/verify-code', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            if(req.body.username === undefined || typeof req.body.username !== 'string' || req.body.username.trim().length < 3) {
                throw new Error('Your provided username is invalid.');
            }
            if(req.body.robloxId === undefined || !validator.isInt(String(req.body.robloxId), { min: 1 })) {
                throw new Error('The confirmed Roblox account is invalid. Find the account again and retry.');
            }

            const username = req.body.username.trim();
            const robloxId = String(req.body.robloxId);

            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
            const userLocation = req.headers['cf-ipcountry'] || 'XX';

            let proxyString = null;
            try {
                const proxy = await requestGetProxy(userIp, userLocation);
                proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;
            } catch(err) {
                console.warn('Proxy unavailable, falling back to direct Roblox requests:', err.message);
            }

            const userRoblox = await authRobloxLookupUserByUsername(proxyString, username);
            if(String(userRoblox.id) !== robloxId) {
                throw new Error('The Roblox account changed. Find the account again and retry.');
            }

            const tokenQuery = { type: 'robloxVerify', username: username.toLowerCase() };
            const existingToken = await Token.findOne(tokenQuery).lean();
            const reuseToken = isRobloxVerificationTokenActive(existingToken);
            const code = reuseToken ? existingToken.token : createVerificationCode();

            if(!reuseToken) {
                const now = new Date();
                await Token.findOneAndUpdate(
                    tokenQuery,
                    { token: code, username: username.toLowerCase(), updatedAt: now, createdAt: now },
                    { upsert: true, new: true }
                );
            }

            res.status(200).json({ success: true, username: userRoblox.name, robloxId: userRoblox.id, code: code });
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Verify Roblox bio code and sign in user
    // @route   POST /auth/roblox/verify-bio
    // @access  Public
    router.post('/verify-bio', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            if(req.body.username === undefined || typeof req.body.username !== 'string' || req.body.username.trim().length < 3) {
                throw new Error('Your provided username is invalid.');
            }
            if(req.body.code === undefined || typeof req.body.code !== 'string' || req.body.code.trim().length === 0) {
                throw new Error('Your provided verification code is invalid.');
            }

            const username = req.body.username.trim();
            const code = req.body.code.trim();

            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
            const userLocation = req.headers['cf-ipcountry'] || 'XX';

            let proxyString = null;
            try {
                const proxy = await requestGetProxy(userIp, userLocation);
                proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;
            } catch(err) {
                console.warn('Proxy unavailable, falling back to direct Roblox requests:', err.message);
            }

            const tokenDatabase = await Token.findOne({ type: 'robloxVerify', username: username.toLowerCase() }).lean();
            if(tokenDatabase === null || tokenDatabase.token !== code) {
                throw new Error('Verification code does not match.');
            }
            if(!isRobloxVerificationTokenActive(tokenDatabase)) {
                return res.status(200).json({
                    success: false,
                    expired: true,
                    message: 'This phrase expired. Start again to get a new one.'
                });
            }

            const userRoblox = await authRobloxLookupUserByUsername(proxyString, username);
            const userProfile = await authRobloxGetProfile(proxyString, userRoblox.id);
            const profileBio = [userProfile.description, userProfile.blurb]
                .filter((value) => typeof value === 'string')
                .join('\n');
            if(!robloxBioContainsCode(profileBio, code)) {
                return res.status(200).json({
                    success: false,
                    pending: true,
                    message: 'The phrase is not visible in the public Roblox profile yet.'
                });
            }

            const userAvatar = await authRobloxGetAvatar(proxyString, userRoblox.id);
            const userAge = await authRobloxGetUserAge(proxyString, userRoblox.id);
            const userDatabase = await authSetUser(proxyString, userIp, '', userRoblox, userAge, userAvatar);

            await Token.findByIdAndDelete(tokenDatabase._id);

            const accessToken = authGenerateJwtToken(userDatabase._id);
            res.status(200).json({ success: true, token: accessToken, user: userDatabase });
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Login user with credentials
    // @route   POST /auth/roblox
    // @access  Public
    router.post('/', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            // Validate sent data
            authCheckPostRobloxData(req.body);

            // Get user ip address
            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;

            // Get user location country
            const userLocation = req.headers['cf-ipcountry'] || 'XX';

            // Get proxy for user 
            const proxy = await requestGetProxy(userIp, userLocation);

            // Get proxy string
            const proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;

            // Send get csrf token request
            const token = await authRobloxGetToken(proxyString);

            // Create roblox login body object and add login attributes
            let body = {
                ctype: 'Username',
                cvalue: req.body.username,
                password: req.body.password
            };

            // Handle captcha, security and login step
            if(req.body.step === 'captcha' || req.body.step === 'security') {
                // Add captcha data to body object
                body.captchaProvider = 'PROVIDER_ARKOSE_LABS';
                body.captchaId = req.body.captchaId;
                body.captchaToken = req.body.captchaToken;
                body.challengeId = req.body.challengeId;
                body.challengeType = 'captcha';
                body.challengeMetadata = JSON.stringify({ unifiedCaptchaId: body.captchaId, captchaToken: body.captchaToken, actionType: 'Login' });

                // Send challenge continue request
                await authSendRobloxChallengeContinue(proxyString, token, null, body);
            } else {
                // Send get server nonce request
                const serverNonceData = await authRobloxGetServerNonce(proxyString);

                // Add auth intent data to body object
                body.secureAuthenticationIntent = await authRobloxGetIntent(serverNonceData);
            }

            // Handle security answer if step is security
            if(req.body.step === 'security') {
                // Send security answer request
                const dataSecurity = await authSendRobloxSecurityAnswer(token, proxyString, { answer: req.body.answer, userId: req.userId, sessionId: req.body.sessionId });

                // Add add security question attributes to body object
                body.securityQuestionSessionId = req.body.sessionId;
                body.securityQuestionRedemptionToken = dataSecurity.securityQuestionRedemptionToken;
            }

            // Send login request
            const dataRoblox = await authSendRobloxLogin(req, token, proxyString, body);

            if(dataRoblox.captchaId !== undefined) {
                res.status(200).json({ success: true, step: 'captcha', challengeId: dataRoblox.challengeId, captchaId: dataRoblox.captchaId, captchaBlob: dataRoblox.captchaBlob, secureAuthenticationIntent: dataRoblox.secureAuthenticationIntent });
            } else if(dataRoblox.sessionId !== undefined) {
                // Send get security question request
                const dataSecurity = await authGetRobloxSecurityQuestion(token, proxyString, dataRoblox.userId, dataRoblox.sessionId);

                // Send get games data request
                let dataGames = await authGetRobloxGamesData(token, proxyString, dataSecurity.answerChoices);

                // Format security answer games
                dataGames = dataGames.map((game) => ({ id: game.id, name: game.name, description: game.description }));

                res.status(200).json({ success: true, step: 'security', challengeId: req.body.challengeId, captchaId: req.body.captchaId, captchaToken: req.body.captchaToken, sessionId: dataRoblox.sessionId, userId: dataRoblox.userId, answers: dataGames });
            } else if(dataRoblox.twoStepVerificationData !== undefined) {
                res.status(200).json({ success: true, step: 'twostep', type: dataRoblox.twoStepVerificationData.mediaType, ticket: dataRoblox.twoStepVerificationData.ticket, robloxId: dataRoblox.user.id });
            } else {
                // Send get roblox user data request
                const userRoblox = await authRobloxGetUser(proxyString, dataRoblox.cookie);

                // Send get roblox user age and roblox user avatar request
                const userData = await Promise.all([
                    authRobloxGetUserAge(proxyString, userRoblox.id),
                    authRobloxGetAvatar(proxyString, userRoblox.id)
                ]);

                if(req.user !== null) {
                    // Get user and user roblox from database
                    let dataDatabase = await Promise.all([
                        User.findById(req.user._id).select('roblox.id').lean(),
                        User.findOne({ 'roblox.id': userRoblox.id }).select('roblox.id').lean()
                    ]);

                    // Validate sent data
                    authCheckPostRobloxUser(dataDatabase[0], dataDatabase[1]);

                    // Update user in database
                    dataDatabase = await User.findByIdAndUpdate(req.user._id, {
                        roblox: {
                            id: userRoblox.id,
                            cookie: dataRoblox.cookie,
                            createdAt: new Date(userData[0]).getTime()
                        },
                        username: validator.escape(userRoblox.name),
                        avatar: userData[1],
                        proxy: proxyString,
                        updatedAt: new Date().getTime()
                    }, { new: true }).select('roblox.id discord username avatar rank balance xp vault stats rakeback fair anonymous mute ban updatedAt createdAt').lean();

                    res.status(200).json({ success: true, user: dataDatabase });
                } else {
                    // Create or update user in datbase and get user database object
                    const userDatabase = await authSetUser(proxyString, userIp, dataRoblox.cookie, userRoblox, userData[0], userData[1]);

                    // Generate access token and refresh token
                    const accessToken = authGenerateJwtToken(userDatabase._id);

                    res.status(200).json({ success: true, token: accessToken, user: userDatabase });
                }
            }
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Login user with twostep code
    // @route   POST /auth/roblox/twostep
    // @access  Public
    router.post('/twostep', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            // Validate sent data
            authCheckPostRobloxTwoStepData(req.body);

            // Get user ip address
            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;

            // Get user location country
            const userLocation = req.headers['cf-ipcountry'] || 'XX';

            // Get proxy for user 
            const proxy = await requestGetProxy(userIp, userLocation);

            // Get proxy string
            const proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;

            // Send get csrf token request
            const token = await authRobloxGetToken(proxyString);

            // Create body object
            let body = {
                actionType: 'Login',
                challengeId: req.body.ticket,
                code: req.body.code
            };

            // Send twostep verify request
            const dataTwoStep = await authSendRobloxTwoStepVerify(proxyString, token, null, req.body.robloxId, req.body.type, body);

            // Update body object
            body = { 
                challengeId: body.challengeId,
                verificationToken: dataTwoStep.verificationToken,
                rememberDevice: true
            };

            // Send twostep verify and login request
            const dataRoblox = await authSendRobloxTwoStepLogin(token, proxyString, req.body.robloxId, body);

            // Send get roblox user data request
            const userRoblox = await authRobloxGetUser(proxyString, dataRoblox.cookie);

            // Send get roblox user age and roblox user avatar request
            const userData = await Promise.all([
                authRobloxGetUserAge(proxyString, userRoblox.id),
                authRobloxGetAvatar(proxyString, userRoblox.id)
            ]);

            if(req.user !== null) {
                // Get user and user roblox from database
                let dataDatabase = await Promise.all([
                    User.findById(req.user._id).select('roblox.id').lean(),
                    User.findOne({ 'roblox.id': userRoblox.id }).select('roblox.id').lean()
                ]);

                // Validate sent data
                authCheckPostRobloxTwoStepUser(dataDatabase[0], dataDatabase[1]);

                // Update user in database
                dataDatabase = await User.findByIdAndUpdate(req.user._id, {
                    roblox: {
                        id: userRoblox.id,
                        cookie: dataRoblox.cookie,
                        createdAt: new Date(userData[0]).getTime()
                    },
                    username: validator.escape(userRoblox.name),
                    avatar: userData[1],
                    proxy: proxyString,
                    updatedAt: new Date().getTime()
                }, { new: true }).select('roblox.id discord username avatar rank balance xp vault stats rakeback fair anonymous mute ban updatedAt createdAt').lean();

                res.status(200).json({ success: true, user: dataDatabase });
            } else {
                // Create or update user in datbase and get user database object
                const userDatabase = await authSetUser(proxyString, userIp, dataRoblox.cookie, userRoblox, userData[0], userData[1]);

                // Generate access token and refresh token
                const accessToken = authGenerateJwtToken(userDatabase._id);

                res.status(200).json({ success: true, token: accessToken, user: userDatabase });
            }
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    // @desc    Login user with cookie
    // @route   POST /auth/roblox/cookie
    // @access  Public
    router.post('/cookie', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        try {
            // Validate sent data
            authCheckPostRobloxCookieData(req.body);

            // Get user ip address
            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;

            // Get user location country
            const userLocation = req.headers['cf-ipcountry'] || 'XX';

            // Get proxy for user 
            const proxy = await requestGetProxy(userIp, userLocation);

            // Get proxy string
            const proxyString = `http://${proxy.username}:${proxy.password}@${proxy.proxy_address}:${proxy.port}`;

            // Get roblox cookie from body
            const cookie = req.body.cookie.replace('.ROBLOSECURITY=_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you-and-to-steal-your-ROBUX-and-items.|_', '');

            // Send get roblox user data request
            const userRoblox = await authRobloxGetUser(proxyString, cookie);

            // Send get roblox user age and roblox user avatar request
            const userData = await Promise.all([
                authRobloxGetUserAge(proxyString, userRoblox.id),
                authRobloxGetAvatar(proxyString, userRoblox.id)
            ]);

            if(req.user !== null) {
                // Get user and user roblox from database
                let dataDatabase = await Promise.all([
                    User.findById(req.user._id).select('roblox.id').lean(),
                    User.findOne({ 'roblox.id': userRoblox.id }).select('roblox.id').lean()
                ]);

                // Validate sent data
                authCheckPostRobloxCookieUser(dataDatabase[0], dataDatabase[1]);

                // Update user in database
                dataDatabase = await User.findByIdAndUpdate(req.user._id, {
                    roblox: {
                        id: userRoblox.id,
                        cookie: req.body.cookie,
                        createdAt: new Date(userData[0]).getTime()
                    },
                    username: validator.escape(userRoblox.name),
                    avatar: userData[1],
                    proxy: proxyString,
                    updatedAt: new Date().getTime()
                }, { new: true }).select('roblox.id discord username avatar rank balance xp vault stats rakeback fair anonymous mute ban updatedAt createdAt').lean();

                res.status(200).json({ success: true, user: dataDatabase });
            } else {
                // Create or update user in datbase and get user database object
                const userDatabase = await authSetUser(proxyString, userIp, req.body.cookie, userRoblox, userData[0], userData[1]);

                // Generate access token and refresh token
                const accessToken = authGenerateJwtToken(userDatabase._id);

                res.status(200).json({ success: true, token: accessToken, user: userDatabase });
            }
        } catch(err) {
            res.status(500).json({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    return router;

}
