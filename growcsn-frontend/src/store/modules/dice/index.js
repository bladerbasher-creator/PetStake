const state = {
    diceGame: null
}

const getters = {
    diceGame: state => state.diceGame
}

const mutations = {
    dice_set_game(state, game) {
        state.diceGame = game;
    }
}

const actions = {
    diceClearGame({ commit }) {
        commit('dice_set_game', null);
    },
    diceSendBetSocket({ getters, commit, dispatch }, data) {
        if(getters.socketDice === null || getters.socketSendLoading !== null) { return; }
        commit('socket_set_send_loading', 'DiceBet');

        getters.socketDice.emit('sendBet', data, (res) => {
            if(res.success === true) {
                commit('auth_update_user', res.user);
                commit('dice_set_game', res.game);
            } else {
                dispatch('notificationShow', res.error);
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
