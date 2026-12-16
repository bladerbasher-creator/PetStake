const validator = require('validator');
const { randomBytes } = require('crypto');
const express = require('express');
const router = express.Router();
const {
    createRobloxOAuthPkcePair,
    createRobloxOAuthAuthorizationUrl,
    getCookieValue,
    robloxOAuthStateMatches
} = require('../../../utils/auth/robloxOAuth');

// Load database models
const User = require('../../../database/models/User');

// Load middleware
const {
    authorizeUser
} = require('../../../middleware/auth');
const {
    rateLimiterStrictMiddleware
} = require('../../../middleware/rateLimiter');

// Load utils
const {
    requestGetProxy
} = require('../../../utils/request');
const {
    authGenerateJwtToken, 
} = require('../../../utils/auth');
const {
    authCheckPostRobloxData,
    authCheckPostRobloxUser,
    authCheckPostRobloxTwoStepData,
    authCheckPostRobloxTwoStepUser,
    authCheckPostRobloxCookieData,
    authCheckPostRobloxCookieUser,
    authSetUser,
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

const ROBLOX_OAUTH_STATE_COOKIE = 'roblox_oauth_state';
const ROBLOX_OAUTH_VERIFIER_COOKIE = 'roblox_oauth_verifier';
const ROBLOX_OAUTH_CALLBACK_PATH = '/auth/roblox/oauth/callback';
const ROBLOX_OAUTH_COOKIE_MAX_AGE = 10 * 60 * 1000;

const getRobloxOAuthSettings = () => {
    const backendUrl = process.env.SERVER_BACKEND_URL;
    const frontendUrl = process.env.SERVER_FRONTEND_URL
        ? process.env.SERVER_FRONTEND_URL.split(',')[0].trim()
        : null;
    if(typeof backendUrl !== 'string' || backendUrl.trim() === '' || !frontendUrl) {
        throw new Error('Roblox OAuth URLs are not configured.');
    }

    const backendOrigin = new URL(backendUrl);
    const frontendOriginUrl = new URL(frontendUrl);
    if(!['http:', 'https:'].includes(backendOrigin.protocol) || !['http:', 'https:'].includes(frontendOriginUrl.protocol)) {
        throw new Error('Roblox OAuth URLs must use HTTP or HTTPS.');
    }

    return {
        clientId: process.env.ROBLOX_OAUTH_CLIENT_ID,
        clientSecret: process.env.ROBLOX_OAUTH_CLIENT_SECRET,
        callbackUrl: new URL(ROBLOX_OAUTH_CALLBACK_PATH, backendOrigin).toString(),
        targetOrigin: frontendOriginUrl.origin,
        secureCookies: backendOrigin.protocol === 'https:'
    };
};

const renderRobloxOAuthResult = (res, settings, result) => {
    const payload = Buffer.from(JSON.stringify({
        type: 'roblox-oauth-result',
        ...result
    }), 'utf8').toString('base64');

    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');
    return res.render('robloxOAuth', {
        payload,
        targetOriginJson: JSON.stringify(settings.targetOrigin)
    });
};

const createRobloxOAuthCookieOptions = (settings) => ({
    httpOnly: true,
    secure: settings.secureCookies,
    sameSite: 'lax',
    path: ROBLOX_OAUTH_CALLBACK_PATH
});

module.exports = () => {

    // @desc    Start Roblox OAuth sign-in
    // @route   GET /auth/roblox/oauth
    // @access  Public
    router.get('/oauth', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        let settings;
        try {
            settings = getRobloxOAuthSettings();
            if(!settings.clientId || !settings.clientSecret) {
                return renderRobloxOAuthResult(res, settings, {
                    success: false,
                    message: 'Roblox sign-in is not configured yet. The site owner must add the Roblox OAuth credentials in Render.'
                });
            }

            const state = randomBytes(32).toString('base64url');
            const { codeVerifier, codeChallenge } = createRobloxOAuthPkcePair();
            const cookieOptions = createRobloxOAuthCookieOptions(settings);
            res.cookie(ROBLOX_OAUTH_STATE_COOKIE, state, {
                ...cookieOptions,
                maxAge: ROBLOX_OAUTH_COOKIE_MAX_AGE
            });
            res.cookie(ROBLOX_OAUTH_VERIFIER_COOKIE, codeVerifier, {
                ...cookieOptions,
                maxAge: ROBLOX_OAUTH_COOKIE_MAX_AGE
            });

            const authorizationUrl = createRobloxOAuthAuthorizationUrl({
                clientId: settings.clientId,
                redirectUri: settings.callbackUrl,
                state,
                codeChallenge
            });
            res.redirect(302, authorizationUrl);
        } catch(err) {
            console.error('Failed to start Roblox OAuth:', err.message);
            if(settings) {
                return renderRobloxOAuthResult(res, settings, {
                    success: false,
                    message: 'Unable to start Roblox sign-in. Please try again.'
                });
            }
            res.status(500).send('Roblox sign-in is unavailable because its URLs are not configured.');
        }
    });

    // @desc    Complete Roblox OAuth sign-in
    // @route   GET /auth/roblox/oauth/callback
    // @access  Public
    router.get('/oauth/callback', [rateLimiterStrictMiddleware, authorizeUser(false)], async(req, res) => {
        let settings;
        try {
            settings = getRobloxOAuthSettings();
        } catch(err) {
            console.error('Roblox OAuth URLs are not configured:', err.message);
            return res.status(500).send('Roblox sign-in is unavailable because its URLs are not configured.');
        }

        const cookieOptions = createRobloxOAuthCookieOptions(settings);
        const storedState = getCookieValue(req.headers.cookie, ROBLOX_OAUTH_STATE_COOKIE);
        const codeVerifier = getCookieValue(req.headers.cookie, ROBLOX_OAUTH_VERIFIER_COOKIE);
        res.clearCookie(ROBLOX_OAUTH_STATE_COOKIE, cookieOptions);
        res.clearCookie(ROBLOX_OAUTH_VERIFIER_COOKIE, cookieOptions);

        let failureMessage = 'Roblox sign-in failed. Please try again.';
        try {
            if(!robloxOAuthStateMatches(req.query.state, storedState)) {
                failureMessage = 'Your Roblox sign-in session expired. Start again.';
                throw new Error('OAuth state did not match.');
            }
            if(typeof req.query.error === 'string') {
                failureMessage = 'Roblox sign-in was cancelled.';
                throw new Error(`Roblox OAuth returned ${req.query.error}.`);
            }
            if(typeof req.query.code !== 'string' || req.query.code.length === 0 || !codeVerifier) {
                failureMessage = 'Roblox did not complete the sign-in. Start again.';
                throw new Error('OAuth callback did not contain a valid code and verifier.');
            }
            if(!settings.clientId || !settings.clientSecret) {
                failureMessage = 'Roblox sign-in is not configured yet. The site owner must add the Roblox OAuth credentials in Render.';
                throw new Error('Roblox OAuth client credentials are missing.');
            }

            const tokenRequest = new URLSearchParams({
                client_id: settings.clientId,
                client_secret: settings.clientSecret,
                grant_type: 'authorization_code',
                code: req.query.code,
                redirect_uri: settings.callbackUrl,
                code_verifier: codeVerifier
            });
            const tokenResponse = await fetch('https://apis.roblox.com/oauth/v1/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: tokenRequest
            });
            if(!tokenResponse.ok) {
                failureMessage = 'Roblox could not complete the sign-in. Please try again.';
                throw new Error(`Roblox token exchange returned HTTP ${tokenResponse.status}.`);
            }

            const tokenData = await tokenResponse.json();
            if(typeof tokenData.access_token !== 'string' || tokenData.access_token.length === 0) {
                failureMessage = 'Roblox did not return an access token. Please try again.';
                throw new Error('Roblox token response did not contain an access token.');
            }

            const userInfoResponse = await fetch('https://apis.roblox.com/oauth/v1/userinfo', {
                headers: { Authorization: `Bearer ${tokenData.access_token}` }
            });
            if(!userInfoResponse.ok) {
                failureMessage = 'Roblox could not confirm your account. Please try again.';
                throw new Error(`Roblox userinfo returned HTTP ${userInfoResponse.status}.`);
            }

            const userInfo = await userInfoResponse.json();
            const robloxId = typeof userInfo.sub === 'string' ? userInfo.sub : '';
            const username = typeof userInfo.preferred_username === 'string' ? userInfo.preferred_username.trim() : '';
            if(!/^\d+$/.test(robloxId) || username.length < 3) {
                failureMessage = 'Roblox did not return the account details required to sign in.';
                throw new Error('Roblox userinfo did not include a valid user ID and username.');
            }

            const createdAtClaim = userInfo.created_at;
            const createdAtSeconds = typeof createdAtClaim === 'number' ||
                (typeof createdAtClaim === 'string' && /^\d+(?:\.\d+)?$/.test(createdAtClaim))
                ? Number(createdAtClaim)
                : NaN;
            const createdAt = Number.isFinite(createdAtSeconds) && createdAtSeconds > 0
                ? new Date(createdAtSeconds * 1000)
                : typeof createdAtClaim === 'string' ? new Date(createdAtClaim) : null;
            const userAge = createdAt !== null && !Number.isNaN(createdAt.getTime())
                ? createdAt.toISOString()
                : await authRobloxGetUserAge(null, robloxId);
            const userAvatar = await authRobloxGetAvatar(null, robloxId);
            const existingUser = await User.findOne({ 'roblox.id': robloxId }).select('roblox.cookie proxy').lean();
            const cookieRoblox = existingUser && existingUser.roblox && typeof existingUser.roblox.cookie === 'string'
                ? existingUser.roblox.cookie
                : '';
            const proxy = existingUser && typeof existingUser.proxy === 'string' ? existingUser.proxy : null;
            const userIp = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
            const userRoblox = { id: robloxId, name: username };
            const userDatabase = await authSetUser(proxy, userIp, cookieRoblox, userRoblox, userAge, userAvatar);
            const accessToken = authGenerateJwtToken(userDatabase._id);

            return renderRobloxOAuthResult(res, settings, {
                success: true,
                token: accessToken,
                user: userDatabase
            });
        } catch(err) {
            console.error('Roblox OAuth callback failed:', err.message);
            return renderRobloxOAuthResult(res, settings, {
                success: false,
                message: failureMessage
            });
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
