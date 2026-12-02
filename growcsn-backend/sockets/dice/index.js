const jwt = require('jsonwebtoken');

const User = require('../../database/models/User');
const { rateLimiter } = require('../../middleware/rateLimiter');
const {
    socketCheckUserData,
    socketCheckConnectionLimit,
    socketAddConnectionLimit,
    socketRemoveConnectionLimit,
    socketCheckAntiSpam,
    socketRemoveAntiSpam
} = require('../../utils/socket');
const { settingCheck } = require('../../utils/setting');
const { diceSendBetSocket } = require('../../controllers/dice');

module.exports = (io) => {
    io.of('/dice').use(async(socket, next) => {
        try {
            const identifier = socket.handshake.headers['cf-connecting-ip'] || socket.conn.remoteAddress;
            await socketCheckConnectionLimit('dice', identifier);

            if(socket.handshake.auth !== undefined && socket.handshake.auth.token !== undefined) {
                try {
                    socket.decoded = await jwt.verify(socket.handshake.auth.token, process.env.TOKEN_SECRET);
                    if(socket.decoded && socket.decoded._id !== undefined) {
                        socket.join(socket.decoded._id.toString());
                    }
                } catch(err) {
                    return next(new Error('You need to sign in to perform this action.'));
                }

                next();
            } else {
                next(new Error('You need to sign in to perform this action.'));
            }
        } catch(err) {
            next({ success: false, error: { type: 'error', message: err.message } });
        }
    });

    io.of('/dice').on('connection', (socket) => {
        const identifier = socket.handshake.headers['cf-connecting-ip'] || socket.conn.remoteAddress;
        socketAddConnectionLimit('dice', identifier);

        socket.on('sendBet', async(data, callback) => {
            if(typeof callback !== 'function') { return; }
            if(socket.decoded === undefined || socket.decoded === null) {
                callback({ success: false, error: { type: 'error', message: 'You need to sign in to perform this action.' } });
                return;
            }

            try {
                await rateLimiter.consume(identifier);
                await socketCheckAntiSpam(socket.decoded._id);

                const user = await User.findById(socket.decoded._id)
                    .select('roblox.id username avatar rank balance xp stats limits rakeback affiliates anonymous mute ban createdAt')
                    .lean();
                socketCheckUserData(user, true);
                settingCheck(user, 'games.dice.enabled');
                diceSendBetSocket(io, socket, user, data, callback);
            } catch(err) {
                socketRemoveAntiSpam(socket.decoded._id);
                callback({
                    success: false,
                    error: {
                        type: 'error',
                        message: err.message !== undefined ? err.message : 'You need to slow down, you have sent too many requests. Try again in a minute.'
                    }
                });
            }
        });

        socket.on('disconnect', () => {
            socketRemoveConnectionLimit('dice', identifier);
        });
    });
}
