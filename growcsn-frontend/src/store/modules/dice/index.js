const state = {
    diceGame: null,
    diceBalanceHeld: false,
    dicePendingSettlement: null,
    diceDeferredUser: null
}

const getUserUpdatedAt = (user) => {
    const updatedAt = new Date(user && user.updatedAt ? user.updatedAt : 0).getTime();
    return Number.isNaN(updatedAt) ? 0 : updatedAt;
}

const getters = {
    diceGame: state => state.diceGame,
    diceBalanceHeld: state => state.diceBalanceHeld,
    dicePendingSettlement: state => state.dicePendingSettlement,
    diceDeferredUser: state => state.diceDeferredUser
}

const mutations = {
    dice_set_game(state, game) {
        state.diceGame = game;
    },
    dice_set_balance_held(state, held) {
        state.diceBalanceHeld = held;
    },
    dice_set_pending_settlement(state, settlement) {
        state.dicePendingSettlement = settlement;
    },
    dice_set_deferred_user(state, user) {
        if(user === null || state.diceDeferredUser === null || getUserUpdatedAt(user) >= getUserUpdatedAt(state.diceDeferredUser)) {
            state.diceDeferredUser = user;
        }
    }
}

const actions = {
    diceClearGame({ commit }) {
        commit('dice_set_game', null);
    },
    diceFinalizeBetBalance({ getters, commit }, expectedGameId) {
        const settlement = getters.dicePendingSettlement;
        if(expectedGameId !== undefined && (settlement === null || settlement.gameId !== expectedGameId)) { return; }

        const deferredUser = getters.diceDeferredUser;
        let user = settlement !== null ? settlement.user : null;
        if(deferredUser !== null && (user === null || getUserUpdatedAt(deferredUser) > getUserUpdatedAt(user))) {
            user = deferredUser;
        }

        const currentUser = getters.authUser.user;
        if(currentUser !== null && user !== null && getUserUpdatedAt(currentUser) > getUserUpdatedAt(user)) {
            user = currentUser;
        }

        if(user !== null) {
            commit('auth_update_user', user);
        }
        commit('dice_set_pending_settlement', null);
        commit('dice_set_deferred_user', null);
        commit('dice_set_balance_held', false);
    },
    diceSendBetSocket({ getters, commit, dispatch }, data) {
        if(getters.socketDice === null || getters.socketSendLoading !== null) { return; }
        commit('socket_set_send_loading', 'DiceBet');
        commit('dice_set_balance_held', true);
        commit('dice_set_pending_settlement', null);
        commit('dice_set_deferred_user', null);

        getters.socketDice.emit('sendBet', data, (res) => {
            if(res.success === true) {
                if(getters.diceBalanceHeld) {
                    commit('dice_set_pending_settlement', {
                        user: res.user,
                        gameId: res.game._id
                    });
                } else {
                    commit('auth_update_user', res.user);
                }
                commit('dice_set_game', res.game);
            } else {
                dispatch('notificationShow', res.error);
                dispatch('diceFinalizeBetBalance');
            }

            commit('socket_set_send_loading', null);
        });
    }
}

export default {
    state,
    getters,
    mutations,
    actions
}
