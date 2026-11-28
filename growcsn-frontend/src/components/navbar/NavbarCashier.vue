<template>
    <div class="navbar-cashier">
        <div class="cashier-balance">
            <div class="balance-inner">
                <img src="@/assets/img/icons/coin.svg" alt="icon" />
                <AmountNumber v-bind:amount="authUser.user.balance" />
                <IconDropdown aria-hidden="true" />
            </div>
        </div>
        <button v-on:click="modalsSetShow('Cashier')" class="button-wallet" aria-label="Open wallet">
            <div class="button-inner">
                <IconCashier />
                <span>WALLET</span>
            </div>
        </button>
    </div>
</template>

<script>
    import { mapGetters, mapActions } from 'vuex';
    import AmountNumber from '@/components/AmountNumber';
    import IconCashier from '@/components/icons/IconCashier';
    import IconDropdown from '@/components/icons/IconDropdown';

    export default {
        name: 'NavbarCashier',
        components: {
            AmountNumber,
            IconCashier,
            IconDropdown
        },
        methods: {
            ...mapActions([
                'modalsSetShow'
            ])
        },
        computed: {
            ...mapGetters([
                'authUser'
            ]),
            navbarGetBalance() {
               return this.$formatAmount(this.authUser.user.balance);
           }
        }
    }
</script>

<style scoped>
    .navbar-cashier {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .navbar-cashier button.button-wallet {
        width: 98px;
        height: 40px;
        position: relative;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 6px;
        background: linear-gradient(250deg, #00ffc2 0%, #00aa6d 100%);
        filter: drop-shadow(0px 4px 16px rgba(0, 255, 194, 0.22));
        transition: all .2s;
    }

    .button-wallet:hover {
        transition-duration: .2s; 
        opacity: .8;
    }
    .button-wallet:active {
        transition-duration: .2s;
        scale: .9;
    }
    .navbar-cashier button.button-wallet .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        padding: 0 8px;
        font-size: 13px;
        font-weight: 800;
        color: #ffffff;
    }

    .navbar-cashier button.button-wallet .button-inner svg {
        width: 16px;
        height: 16px;
        fill: #ffffff;
    }

    .navbar-cashier .cashier-balance {
        width: 132px;
        height: 40px;
        position: relative;
        padding: 1px;
        border-radius: 7px;
        background: linear-gradient(180deg, #223a4e 0%, #04131f 100%);
        filter: drop-shadow(0px 4px 16px rgba(15, 41, 63, 0.65));
    }

    .navbar-cashier .balance-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: flex-start;
        align-items: center;
        gap: 8px;
        padding: 0 10px;
        background-color: #021726;
        border-radius: 6px;
    }

    .navbar-cashier .balance-inner img {
        width: 16px;
        height: 16px;
        flex: 0 0 auto;
    }

    .navbar-cashier .balance-inner .amount-number {
        flex: 1;
    }

    .navbar-cashier .balance-inner > svg {
        width: 9px;
        height: 6px;
        flex: 0 0 auto;
        fill: #91a6b8;
    }

    @media only screen and (max-width: 1175px) {

        .navbar-cashier button.button-wallet {
            width: 38px;
            height: 38px;
        }

        .navbar-cashier button.button-wallet .button-inner {
            padding: 0;
        }

        .navbar-cashier button.button-wallet .button-inner svg {
            width: 16px;
        }

        .navbar-cashier button.button-wallet .button-inner span {
            display: none;
        }

        .navbar-cashier .cashier-balance {
            width: 112px;
            height: 38px;
        }

        .navbar-cashier .balance-inner {
            gap: 6px;
            padding: 0 8px;
        }

        .navbar-cashier .balance-inner img {
            width: 18px;
            height: 18px;
        }

        .navbar-cashier .balance-inner > svg {
            display: none;
        }

    }
</style>
