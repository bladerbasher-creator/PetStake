<template>
    <div class="modal-cashier">
        <div class="cashier-intro">
            <div>
                <div class="cashier-eyebrow">ACCOUNT</div>
                <h1>Wallet</h1>
                <p>Manage your deposits and withdrawals.</p>
            </div>
        </div>
        <div class="cashier-header" role="tablist" aria-label="Wallet actions">
            <button v-on:click="modalSetTab('deposit')" class="button-nav" type="button" role="tab" aria-controls="cashier-content" v-bind:aria-selected="modalTab === 'deposit'" v-bind:class="{ 'button-active': modalTab === 'deposit' }">
                <div class="button-inner">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0.641623 6.6792C0.996005 6.6792 1.28331 6.9665 1.28331 7.32089L1.28331 12.4544C1.28331 12.5725 1.37905 12.6683 1.49721 12.6683L11.7642 12.6683C11.8823 12.6683 11.9781 12.5725 11.9781 12.4544L11.9781 7.32089C11.9781 6.9665 12.2654 6.6792 12.6198 6.6792C12.9742 6.6792 13.2615 6.9665 13.2615 7.32089L13.2615 12.4544C13.2615 13.2813 12.5911 13.9517 11.7642 13.9517L1.49721 13.9517C0.670284 13.9517 -6.51384e-05 13.2813 -6.51023e-05 12.4544L-6.48779e-05 7.32089C-6.48624e-05 6.9665 0.28724 6.6792 0.641623 6.6792Z" />
                        <path d="M5.6763 0.0483396C5.20376 0.0483396 4.82071 0.431393 4.82071 0.903923L4.82071 5.05863C4.51664 5.07825 4.21273 5.1028 3.90926 5.1323L3.64813 5.15768C3.22351 5.19894 2.96932 5.64984 3.15361 6.03451C3.90318 7.59843 4.92877 9.01425 6.18126 10.2138L6.20804 10.2394C6.44666 10.468 6.82286 10.468 7.06148 10.2394L7.08826 10.2138C8.34075 9.01425 9.36637 7.59843 10.1159 6.03451C10.3002 5.64984 10.046 5.19894 9.62139 5.15768L9.36027 5.1323C9.05676 5.1028 8.7529 5.07825 8.44881 5.05863L8.4488 0.903923C8.4488 0.431402 8.06577 0.0483398 7.59323 0.0483397L5.6763 0.0483396Z" />
                    </svg>
                    <span v-bind:class="{ 'gradient-green': modalTab === 'deposit' }">DEPOSIT</span>
                </div>
            </button>
            <button v-on:click="modalSetTab('withdraw')" class="button-nav" type="button" role="tab" aria-controls="cashier-content" v-bind:aria-selected="modalTab === 'withdraw'" v-bind:class="{ 'button-active': modalTab === 'withdraw' }">
                <div class="button-inner">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12.6201 6.41089C12.2657 6.41089 11.9784 6.69819 11.9784 7.05258L11.9784 12.1861C11.9784 12.3042 11.8827 12.4 11.7645 12.4L1.49751 12.4C1.37938 12.4 1.28362 12.3042 1.28362 12.1861L1.28362 7.05258C1.28362 6.69819 0.996323 6.41089 0.641932 6.41089C0.28754 6.41089 0.000244128 6.69819 0.000244113 7.05258L0.000243888 12.1861C0.000243852 13.013 0.670593 13.6833 1.49751 13.6833L11.7645 13.6833C12.5914 13.6833 13.2618 13.013 13.2618 12.1861L13.2618 7.05258C13.2618 6.69819 12.9745 6.41089 12.6201 6.41089Z" />
                        <path d="M7.58542 10.3625C8.05796 10.3625 8.44101 9.9795 8.44101 9.50697L8.44101 5.35226C8.74508 5.33264 9.04898 5.30809 9.35246 5.27859L9.61358 5.25321C10.0382 5.21195 10.2924 4.76104 10.1081 4.37637C9.35853 2.81245 8.33295 1.39663 7.08046 0.197107L7.05368 0.17144C6.81506 -0.0570862 6.43886 -0.0570861 6.20023 0.17144L6.17345 0.197107C4.92097 1.39663 3.89534 2.81245 3.14584 4.37637C2.96148 4.76104 3.21575 5.21195 3.64033 5.25321L3.90145 5.27859C4.20495 5.30809 4.50881 5.33264 4.81291 5.35226L4.81291 9.50697C4.81291 9.97949 5.19595 10.3625 5.66849 10.3625L7.58542 10.3625Z" />
                    </svg>
                    <span v-bind:class="{ 'gradient-green': modalTab === 'withdraw' }">WITHDRAW</span>
                </div>
            </button>
        </div>

        <div id="cashier-content" class="cashier-content" role="tabpanel">
            <CashierDeposit v-if="modalTab === 'deposit'" />
            <CashierWithdraw v-else-if="modalTab === 'withdraw'" />
        </div>
    </div>
</template>

<script>
    import { mapGetters } from 'vuex';
    import CashierDeposit from '@/components/cashier/CashierDeposit';
    import CashierWithdraw from '@/components/cashier/CashierWithdraw';

    export default {
        name: 'ModalCashier',
        components: {
            CashierDeposit,
            CashierWithdraw
        },
        data() {
            return {
                modalTab: 'deposit'
            }
        },
        methods: {
            modalSetTab(tab) {
                this.modalTab = tab;
            }
        },
        computed: {
            ...mapGetters([ 
                'modalsData'
            ])
        },
        created() {
            if(this.modalsData !== null && this.modalsData.typeCashier !== undefined) {
                this.modalTab = this.modalsData.typeCashier;
            }
        }
    }
</script>

<style scoped>
    .modal-cashier {
        width: 820px;
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 28px 35px 32px;
        border: 1px solid rgba(96, 158, 190, 0.16);
        border-radius: 18px;
        background:
            radial-gradient(75% 65% at 0% 0%, rgba(0, 255, 194, 0.1), transparent 75%),
            linear-gradient(145deg, #08283f 0%, #061e33 100%);
        box-shadow: 0 28px 90px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.035);
    }

    .modal-cashier .cashier-intro {
        width: 100%;
        display: flex;
        align-items: center;
        margin-bottom: 20px;
    }

    .modal-cashier .cashier-eyebrow {
        color: #00cfa3;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.14em;
    }

    .modal-cashier .cashier-intro h1 {
        margin: 3px 0 0;
        color: #f0f8ff;
        font-size: 20px;
        font-weight: 800;
        letter-spacing: -0.02em;
    }

    .modal-cashier .cashier-intro p {
        margin: 3px 0 0;
        color: #8caec3;
        font-size: 12px;
    }

    .modal-cashier .cashier-header {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 5px;
        border: 1px solid rgba(96, 158, 190, 0.12);
        border-radius: 12px;
        background: rgba(2, 20, 35, 0.56);
    }

    .modal-cashier button.button-nav {
        min-width: 142px;
        height: 44px;
        position: relative;
        padding: 0;
        border: 1px solid transparent;
        border-radius: 9px;
        color: #9ab2c2;
        background: transparent;
        transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .modal-cashier button.button-nav.button-active {
        border-color: rgba(0, 255, 194, 0.2);
        color: #e6fff7;
        background: linear-gradient(135deg, rgba(0, 255, 194, 0.15), rgba(0, 255, 194, 0.055));
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.045), 0 5px 16px rgba(0, 0, 0, 0.12);
    }

    .modal-cashier button.button-nav .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        padding: 0 15px;
    }

    .modal-cashier button.button-nav:hover:not(.button-active) {
        border-color: rgba(135, 186, 210, 0.12);
        color: #d3e4ee;
        background: rgba(115, 166, 192, 0.06);
    }

    .modal-cashier button.button-nav .button-inner svg {
        width: 14px;
        height: 14px;
        fill: currentColor;
    }

    .modal-cashier button.button-nav.button-active .button-inner svg {
        color: #00ffc2;
    }

    .modal-cashier button.button-nav .button-inner span {
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.04em;
    }

    .modal-cashier .cashier-content {
        width: 100%;
        padding-top: 24px;
    }

    @media only screen and (max-width: 840px) {

        .modal-cashier {
            width: calc(100vw - 20px);
            padding: 24px 20px 28px;
        }

    }

    @media only screen and (max-width: 500px) {

        .modal-cashier {
            padding: 70px 16px 22px;
        }

        .modal-cashier .cashier-intro {
            margin-bottom: 16px;
        }

        .modal-cashier .cashier-header {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .modal-cashier button.button-nav {
            width: 100%;
            min-width: 0;
        }

        .modal-cashier .cashier-content {
            padding-top: 20px;
        }

    }
</style>
