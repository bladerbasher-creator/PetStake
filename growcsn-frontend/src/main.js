import Vue from 'vue';
import VueMeta from 'vue-meta';
import axios from 'axios';
import formatAmount, { formatGemValue } from './formatAmount';

import App from './App.vue';
import router from './router';
import store from './store';

import '@/assets/css/global.css';
import '@/assets/css/new-ui.css';

Vue.use(VueMeta);

Vue.config.productionTip = false;
Vue.prototype.$formatAmount = formatAmount;
Vue.prototype.$formatGemValue = formatGemValue;

console.log('VUE_APP_BACKEND_URL=', process.env.VUE_APP_BACKEND_URL);
console.log('VUE_APP_SOCKET_URL=', process.env.VUE_APP_SOCKET_URL);
axios.defaults.baseURL = process.env.VUE_APP_BACKEND_URL;

store.dispatch('ps99CatalogLoad').catch((error) => {
    console.error('Failed to load PS99 catalog:', error.message);
});
setInterval(() => {
    if (document.visibilityState === 'visible') {
        store.dispatch('ps99CatalogCheckForUpdates').catch((error) => {
            console.error('Failed to refresh PS99 catalog:', error.message);
        });
    }
}, 5 * 60 * 1000);

const token = localStorage.getItem('token');
if (token !== undefined && token !== null) {
    axios.defaults.headers.common['x-auth-token'] = token;
}

new Vue({
    router,
    store,
    render: h => h(App)
}).$mount('#app');
