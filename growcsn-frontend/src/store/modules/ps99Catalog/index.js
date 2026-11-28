import axios from 'axios';

const state = {
    items: [],
    updatedAt: null,
    loaded: false,
    loading: false,
    error: null
};

let activeLoad = null;

const getters = {
    ps99CatalogItems: state => state.items,
    ps99CatalogUpdatedAt: state => state.updatedAt
};

const mutations = {
    ps99_catalog_load_start(state) {
        state.loading = true;
        state.error = null;
    },
    ps99_catalog_load_success(state, catalog) {
        state.items = catalog.items;
        state.updatedAt = catalog.updatedAt || null;
        state.loaded = true;
        state.loading = false;
        state.error = null;
    },
    ps99_catalog_load_failure(state, message) {
        state.loading = false;
        state.error = message;
    }
};

const actions = {
    ps99CatalogLoad({ commit }) {
        if (activeLoad) {
            return activeLoad;
        }

        commit('ps99_catalog_load_start');
        activeLoad = axios.get('/catalog/ps99')
            .then((response) => {
                const catalog = response.data;
                if (!catalog || catalog.success !== true || catalog.game !== 'PS99' || !Array.isArray(catalog.items)) {
                    throw new Error('The PS99 catalog response is invalid.');
                }
                commit('ps99_catalog_load_success', catalog);
                return catalog;
            })
            .catch((error) => {
                const message = error.response?.data?.message || error.message || 'Unable to load the PS99 catalog.';
                commit('ps99_catalog_load_failure', message);
                throw error;
            })
            .finally(() => {
                activeLoad = null;
            });

        return activeLoad;
    },
    async ps99CatalogCheckForUpdates({ state, commit, dispatch }) {
        try {
            const response = await axios.get('/catalog/ps99/meta');
            const metadata = response.data;
            if (!metadata || metadata.success !== true || metadata.game !== 'PS99' || !Number.isInteger(metadata.itemCount)) {
                throw new Error('The PS99 catalog status response is invalid.');
            }

            if (!state.loaded || metadata.updatedAt !== state.updatedAt || metadata.itemCount !== state.items.length) {
                return dispatch('ps99CatalogLoad');
            }
            return false;
        } catch (error) {
            const message = error.response?.data?.message || error.message || 'Unable to check the PS99 catalog.';
            commit('ps99_catalog_load_failure', message);
            throw error;
        }
    }
};

export default {
    state,
    getters,
    mutations,
    actions
};
