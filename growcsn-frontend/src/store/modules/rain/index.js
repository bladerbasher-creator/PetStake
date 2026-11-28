import formatAmount from '@/formatAmount';

const state = {
    rainDropdownTip: false
}

const getters = {
    rainDropdownTip: state => state.rainDropdownTip
}

const mutations = {
    rain_set_dropdown_tip(state, value) {
        state.rainDropdownTip = value;
    }
}

const actions = {
    rainSetDropdownTip({ commit }, value) {
        commit('rain_set_dropdown_tip', value);
    },
    rainPayoutSocket({ dispatch }, data) {
        dispatch('notificationShow', { type: 'success', message: 'You\'ve received ' + formatAmount(data.transaction.amount) + ' Gems from the rain.' });
    }
}

const rain = {
    state,
    mutations,
    actions,
    getters
}

export default rain;
