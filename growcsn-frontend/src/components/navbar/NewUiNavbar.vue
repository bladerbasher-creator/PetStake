<template>
    <header id="new-ui-navbar">
        <router-link to="/" class="brand" aria-label="PetStake home">
            <span class="brand-mark">P</span>
            <span>PetStake</span>
        </router-link>

        <nav class="primary-nav" aria-label="Primary navigation">
            <router-link to="/" exact>Home</router-link>
            <router-link to="/crash">Games</router-link>
            <router-link to="/leaderboard">Leaderboard</router-link>
            <router-link v-if="authUser.user !== null" to="/rewards">Rewards</router-link>
        </nav>

        <div class="account-actions">
            <button v-if="authUser.user !== null" v-on:click="modalsSetShow('Cashier')" class="wallet-button">
                <span>Wallet</span>
                <strong>{{ authUser.user.balance !== undefined ? authUser.user.balance : '0' }}</strong>
            </button>
            <button v-else v-on:click="modalsSetShow('Login')" class="sign-in-button">Sign in</button>
            <router-link v-if="authUser.user !== null" to="/profile" class="avatar-button" aria-label="Open profile">
                {{ authInitial }}
            </router-link>
            <button v-on:click="generalSetSidebarMobile(generalSidebarMobile === 'Chat' ? null : 'Chat')" class="chat-button" aria-label="Toggle chat">
                Chat
            </button>
        </div>
    </header>
</template>

<script>
    import { mapActions, mapGetters } from 'vuex';

    export default {
        name: 'NewUiNavbar',
        computed: {
            ...mapGetters(['authUser', 'generalSidebarMobile']),
            authInitial() {
                if(this.authUser.user === null) {
                    return '';
                }

                const name = this.authUser.user.name || this.authUser.user.username || 'P';
                return name.charAt(0).toUpperCase();
            }
        },
        methods: {
            ...mapActions(['modalsSetShow', 'generalSetSidebarMobile'])
        }
    }
</script>

<style scoped>
    #new-ui-navbar {
        height: 76px;
        position: fixed;
        top: 0;
        left: 0;
        right: 320px;
        z-index: 60;
        display: grid;
        grid-template-columns: 220px 1fr auto;
        align-items: center;
        gap: 24px;
        padding: 0 28px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.12);
        background: rgba(8, 12, 24, 0.82);
        backdrop-filter: blur(22px);
    }

    .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #f8fafc;
        font-size: 19px;
        font-weight: 800;
        letter-spacing: -0.04em;
    }

    .brand-mark {
        width: 38px;
        height: 38px;
        display: grid;
        place-items: center;
        border-radius: 12px;
        color: white;
        background: linear-gradient(135deg, #7c3aed, #4f46e5);
        box-shadow: 0 10px 28px rgba(79, 70, 229, 0.38);
    }

    .primary-nav {
        display: flex;
        justify-content: center;
        gap: 6px;
    }

    .primary-nav a {
        padding: 10px 13px;
        border-radius: 10px;
        color: #94a3b8;
        font-size: 14px;
        font-weight: 700;
    }

    .primary-nav a.router-link-active {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.07);
    }

    .account-actions {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .account-actions button,
    .avatar-button {
        height: 40px;
        border-radius: 12px;
    }

    .wallet-button {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 0 13px;
        color: #94a3b8;
        background: #151d32;
        border: 1px solid rgba(148, 163, 184, 0.14);
    }

    .wallet-button strong {
        color: #a7f3d0;
    }

    .sign-in-button {
        padding: 0 16px;
        color: white;
        background: #6366f1;
        font-weight: 800;
    }

    .avatar-button {
        width: 40px;
        display: grid;
        place-items: center;
        color: white;
        background: #1e293b;
        font-weight: 800;
    }

    .chat-button {
        display: none;
        padding: 0 12px;
        color: #cbd5e1;
        background: #151d32;
    }

    @media only screen and (max-width: 1500px) {
        #new-ui-navbar { right: 0; }
    }

    @media only screen and (max-width: 900px) {
        #new-ui-navbar {
            grid-template-columns: 1fr auto;
            padding: 0 16px;
        }

        .primary-nav { display: none; }
        .chat-button { display: block; }
    }

    @media only screen and (max-width: 520px) {
        .brand > span:last-child { display: none; }
        .wallet-button span { display: none; }
        #new-ui-navbar { gap: 8px; }
    }
</style>
