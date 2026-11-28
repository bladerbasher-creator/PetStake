<template>
    <div class="cashier-deposit">
        <section class="deposit-section bot-deposit-section" v-if="botAccounts.length > 0 || botAccountsLoading">
            <div class="bot-deposit-header">
                <div class="section-heading-copy">
                    <div class="section-eyebrow">ITEM DEPOSITS</div>
                    <h2 class="section-title">Bot deposits</h2>
                    <p class="bot-deposit-description">Send items to a bot account and eligible completed trades will be credited to your balance.</p>
                </div>
                <button class="bot-refresh" type="button" v-on:click="loadBotAccounts" :disabled="botAccountsLoading">
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M13.2 5.3A5.7 5.7 0 0 0 3 3.8L1.8 5M1.8 5V2.6M1.8 5h2.5M2.8 10.7A5.7 5.7 0 0 0 13 12.2l1.2-1.2m0 0v2.4m0-2.4h-2.5" />
                    </svg>
                    {{ botAccountsLoading ? 'Refreshing' : 'Refresh' }}
                </button>
            </div>
            <div class="bot-account-list">
                <div v-if="botAccountsLoading && botAccounts.length === 0" class="bot-account-loading" role="status">
                    <span class="loading-indicator"></span>
                    Loading bot accounts...
                </div>
                <div v-else>
                    <div v-for="account in botAccounts" :key="account._id" class="bot-account-card">
                        <div class="bot-account-card-main">
                            <div class="bot-account-avatar">
                                <AvatarImage :image="account.avatar" />
                            </div>
                            <div class="bot-account-copy-wrapper">
                                <div class="bot-account-identity">
                                    <div class="bot-account-username">{{ account.username }}</div>
                                    <div class="bot-account-status" :class="{ online: account.online === true, offline: account.online !== true }">
                                        <span class="status-dot"></span>
                                        <span>{{ account.online === true ? 'Online' : 'Offline' }}</span>
                                    </div>
                                </div>
                                <div class="bot-account-text">Mail your items to <strong>{{ account.username }}</strong> to deposit them automatically.</div>
                            </div>
                        </div>
                        <div class="bot-account-footer">
                            <button class="bot-account-copy" type="button" v-on:click="copyBotName(account.username)">
                                <svg viewBox="0 0 16 16" aria-hidden="true">
                                    <path d="M5.5 5.5h7v8h-7zM3.5 10.5h-1v-8h7v1" />
                                </svg>
                                Copy username
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        <section v-else class="bot-empty-state">
            <div class="empty-state-icon" aria-hidden="true">!</div>
            <div class="empty-state-copy">
                <h2>No bot accounts available</h2>
                <p>Try refreshing in a moment. You can still redeem a bonus code below.</p>
            </div>
            <button class="bot-refresh" type="button" v-on:click="loadBotAccounts" :disabled="botAccountsLoading">
                Refresh accounts
            </button>
        </section>

        <section class="deposit-section bonus-section">
            <div class="section-gift">
                <div class="bonus-heading">
                    <div>
                        <div class="section-eyebrow">EXTRA REWARDS</div>
                        <h2 class="gift-title">Redeem a bonus code</h2>
                        <p class="gift-description">Have a code? Enter it here to claim your reward.</p>
                    </div>
                </div>
                <div class="gift-input">
                    <input v-model="modalGiftCode" type="text" placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Bonus code" autocomplete="off" spellcheck="false" />
                    <button v-on:click="modalRedeemButton()" class="button-redeem" v-bind:disabled="socketSendLoading !== null">
                        <div class="button-inner">REDEEM</div>
                    </button>
                </div>
            </div>
        </section>
    </div>
</template>

<script>
    import axios from 'axios';
    import { mapGetters, mapActions } from 'vuex';
    import CashierElement from '@/components/cashier/CashierElement';
    import AvatarImage from '@/components/AvatarImage';

    export default {
        name: 'CashierDeposit',
        components: {
            CashierElement,
            AvatarImage
        },
        data() {
            return {
                modalGiftCode: null,
                botAccounts: [],
                botAccountsLoading: true,
                botStatusTimer: null
            }
        },
        methods: {
            ...mapActions([
                'notificationShow',
                'modalsSetShow', 
                'modalsSetData',
                'generalSendPromoClaimSocket'
            ]),
            modalRobuxButton() {
                this.modalsSetShow(null);
                this.modalsSetData({ typeCashier: 'deposit' });

                setTimeout(() => { this.modalsSetShow('Robux'); }, 200);
            },
            modalLimitedsButton() {
                this.modalsSetShow(null);
                this.modalsSetData({ typeCashier: 'deposit' });

                this.$router.push({ name: 'LimitedsDeposit' });
            },
            modalSteamButton(game) {
                this.modalsSetShow(null);
                this.modalsSetData({ typeCashier: 'deposit', provider: 'skinify', game: game });

                setTimeout(() => { this.modalsSetShow('Proceed'); }, 200);
            },
            modalCreditButton() {
                this.modalsSetShow(null);
                this.modalsSetData({ typeCashier: 'deposit' });

                setTimeout(() => { this.modalsSetShow('Credit'); }, 200);
            },
            modalCryptoButton(currency) {
                this.modalsSetShow(null);
                this.modalsSetData({ typeCashier: 'deposit', currency: currency });

                setTimeout(() => { this.modalsSetShow('Crypto'); }, 200);
            },
            modalRedeemButton() {
                if(this.modalGiftCode === null || this.modalGiftCode.trim() === '') {
                    this.notificationShow({ type: 'error', message: 'Your entered promo code is invalid.' });
                    return;
                }

                const code = this.modalGiftCode.trim();
                this.generalSendPromoClaimSocket({ code: code });
            },
            modalGiftButton(provider) {
                this.modalsSetShow(null);
                this.modalsSetData({ typeCashier: 'deposit', provider: provider });

                setTimeout(() => { this.modalsSetShow('Gift'); }, 200);
            },
            async loadBotAccounts() {
                this.botAccountsLoading = true;

                try {
                    const res = await axios.get('/bot/gag/accounts');
                    if(res.data.success === true) {
                        this.botAccounts = res.data.accounts;
                    } else {
                        this.notificationShow(res.data.error);
                    }
                } catch(err) {
                    this.notificationShow({ type: 'error', message: 'Unable to load bot accounts.' });
                    this.botAccounts = [];
                }

                this.botAccountsLoading = false;
            },
            copyBotName(name) {
                if(navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    navigator.clipboard.writeText(name).then(() => {
                        this.notificationShow({ type: 'success', message: 'Bot account copied to clipboard.' });
                    }).catch(() => {
                        this.notificationShow({ type: 'error', message: 'Unable to copy bot account.' });
                    });
                }
            }
        },
        computed: {
            ...mapGetters([
                'generalSettings',
                'socketSendLoading'
            ])
        },
        mounted() {
            this.loadBotAccounts();
            this.botStatusTimer = setInterval(() => {
                this.loadBotAccounts();
            }, 15000);
        },
        beforeDestroy() {
            if(this.botStatusTimer !== null) {
                clearInterval(this.botStatusTimer);
            }
        }
    }
</script>

<style scoped>
    .cashier-deposit {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .cashier-deposit .deposit-section {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        margin-top: 0;
    }

    .cashier-deposit .section-title {
        width: 100%;
        margin: 3px 0 0;
        color: #f0f8ff;
        font-size: 18px;
        font-weight: 800;
        letter-spacing: -0.02em;
    }

    .cashier-deposit .section-gift {
        width: 100%;
    }

    .cashier-deposit .gift-title {
        margin: 3px 0 0;
        color: #eff8ff;
        font-size: 16px;
        font-weight: 800;
    }

    .cashier-deposit .gift-description {
        margin: 5px 0 0;
        color: #8caec3;
        font-size: 12px;
        line-height: 1.5;
    }

    .cashier-deposit .gift-input {
        width: min(460px, 100%);
        height: 52px;
        position: relative;
        margin-top: 16px;
    }

    .cashier-deposit .gift-input input {
        width: 100%;
        height: 100%;
        padding: 0 124px 0 16px;
        border: 1px solid rgba(98, 152, 184, 0.22);
        border-radius: 11px;
        outline: none;
        font-size: 13px;
        font-weight: 600;
        color: #ffffff;
        background: rgba(2, 20, 35, 0.72);
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .cashier-deposit .gift-input input:focus {
        border-color: rgba(0, 255, 194, 0.55);
        box-shadow: 0 0 0 3px rgba(0, 255, 194, 0.08);
    }

    .cashier-deposit .gift-input input::placeholder {
        color: #6f899c;
    }

    .cashier-deposit button.button-redeem {
        width: 102px;
        height: 38px;
        position: absolute;
        top: 50%;
        right: 7px;
        transform: translate(0, -50%);
        transition: transform 0.2s ease, opacity 0.2s ease;
    }

    .cashier-deposit button.button-redeem:hover:not(:disabled) {
        transform: translateY(calc(-50% - 1px));
    }

    .cashier-deposit button.button-redeem:disabled {
        cursor: not-allowed;
        opacity: 0.55;
    }

    .cashier-deposit button.button-redeem .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 800;
        color: #ffffff;
        background: linear-gradient(255deg, #00ffc2 0%, #00aa6d 100%);
        box-shadow: 0 5px 14px rgba(0, 198, 147, 0.18);
    }

    @media only screen and (max-width: 840px) {

        .cashier-deposit .section-gift {
            width: calc(33.33% - 8px);
            margin-left: 0;
        }

    }

    .cashier-deposit .bot-deposit-section {
        width: 100%;
        display: flex;
        flex-direction: column;
        margin-top: 0;
    }

    .cashier-deposit .bot-account-list {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-top: 16px;
    }

    .cashier-deposit .bot-deposit-header {
        width: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 24px;
        margin-bottom: 2px;
    }

    .cashier-deposit .section-heading-copy {
        min-width: 0;
    }

    .cashier-deposit .section-eyebrow {
        color: #00cfa3;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.13em;
    }

    .cashier-deposit .bot-deposit-description {
        max-width: 520px;
        margin: 7px 0 0;
        color: #8caec3;
        font-size: 12px;
        line-height: 1.5;
    }

    .cashier-deposit .bot-refresh {
        min-height: 40px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 0 15px;
        border: 1px solid rgba(0, 255, 194, 0.2);
        border-radius: 10px;
        color: #bdf8e8;
        background: rgba(0, 255, 194, 0.06);
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
    }

    .cashier-deposit .bot-refresh svg,
    .cashier-deposit .bot-account-copy svg {
        width: 15px;
        height: 15px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.5;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    .cashier-deposit .bot-refresh:hover {
        border-color: rgba(0, 255, 194, 0.42);
        background: rgba(0, 255, 194, 0.11);
        transform: translateY(-1px);
    }

    .cashier-deposit .bot-refresh:focus-visible,
    .cashier-deposit .bot-account-copy:focus-visible {
        outline: 2px solid #00ffc2;
        outline-offset: 3px;
    }

    .cashier-deposit .bot-refresh:disabled {
        cursor: wait;
        opacity: 0.6;
        transform: none;
    }

    .cashier-deposit .bot-account-card {
        width: 100%;
        padding: 20px 22px;
        border: 1px solid rgba(87, 152, 182, 0.16);
        border-radius: 16px;
        background:
            radial-gradient(80% 130% at 0% 0%, rgba(0, 255, 194, 0.08), transparent 70%),
            linear-gradient(145deg, rgba(3, 27, 43, 0.98), rgba(4, 22, 34, 0.98));
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.025);
        display: flex;
        flex-direction: column;
        gap: 16px;
        transition: border-color 0.2s ease, transform 0.2s ease;
    }

    .cashier-deposit .bot-account-card:hover {
        border-color: rgba(0, 255, 194, 0.24);
        transform: translateY(-1px);
    }

    .cashier-deposit .bot-account-card-main {
        display: flex;
        gap: 14px;
        align-items: center;
        min-width: 0;
    }

    .cashier-deposit .bot-account-avatar {
        width: 52px;
        height: 52px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 52px;
        border-radius: 50%;
        border: 1px solid rgba(0, 255, 194, 0.22);
        color: #baffef;
        background: linear-gradient(145deg, #0b5560, #07334b);
        box-shadow: inset 0 0 16px rgba(0, 255, 194, 0.1), 0 5px 16px rgba(0, 0, 0, 0.16);
        font-size: 18px;
        font-weight: 800;
    }

    .cashier-deposit .bot-account-copy-wrapper {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .cashier-deposit .bot-account-identity {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
    }

    .cashier-deposit .bot-account-username {
        font-size: 15px;
        font-weight: 800;
        color: #ffffff;
        overflow-wrap: anywhere;
    }

    .cashier-deposit .bot-account-text {
        font-size: 13px;
        font-weight: 400;
        line-height: 1.5;
        color: #a7c0d0;
        max-width: 640px;
    }

    .cashier-deposit .bot-account-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        padding-top: 14px;
        border-top: 1px solid rgba(125, 176, 199, 0.1);
    }

    .cashier-deposit .bot-account-copy {
        min-height: 40px;
        display: inline-flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
        padding: 0 15px;
        border: 1px solid rgba(0, 255, 194, 0.2);
        border-radius: 10px;
        color: #c8ffef;
        background: rgba(0, 255, 194, 0.07);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.2s ease, background 0.2s ease, border-color 0.2s ease;
    }

    .cashier-deposit .bot-account-copy:hover {
        transform: translateY(-1px);
        border-color: rgba(0, 255, 194, 0.4);
        background: rgba(0, 255, 194, 0.12);
    }

    .cashier-deposit .bot-account-status {
        width: fit-content;
        padding: 5px 9px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 10px;
        font-weight: 700;
        color: #b9ffe1;
        background: rgba(0, 255, 194, 0.1);
        letter-spacing: 0.01em;
    }

    .cashier-deposit .bot-account-status.online {
        background: rgba(0, 255, 194, 0.14);
        color: #b8ffd8;
    }

    .cashier-deposit .bot-account-status.offline {
        background: rgba(255, 73, 115, 0.14);
        color: #ffb3cb;
    }

    .cashier-deposit .bot-account-status .status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        display: inline-block;
        background: #ff6b87;
        box-shadow: 0 0 12px rgba(255, 107, 135, 0.35);
    }

    .cashier-deposit .bot-account-status.online .status-dot {
        background: #73ffcc;
        box-shadow: 0 0 14px rgba(115, 255, 204, 0.38);
    }

    .cashier-deposit .bot-account-loading,
    .cashier-deposit .bot-empty-state {
        width: 100%;
        border: 1px solid rgba(87, 152, 182, 0.14);
        border-radius: 14px;
        color: #9ab6c8;
        background: rgba(3, 25, 41, 0.55);
    }

    .cashier-deposit .bot-account-loading {
        min-height: 88px;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 10px;
        font-size: 12px;
    }

    .cashier-deposit .loading-indicator {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(0, 255, 194, 0.2);
        border-top-color: #00ffc2;
        border-radius: 50%;
        animation: cashier-spin 0.8s linear infinite;
    }

    @keyframes cashier-spin {
        to { transform: rotate(360deg); }
    }

    .cashier-deposit .bot-empty-state {
        min-height: 112px;
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 18px;
    }

    .cashier-deposit .empty-state-icon {
        width: 34px;
        height: 34px;
        display: flex;
        justify-content: center;
        align-items: center;
        flex: 0 0 34px;
        border-radius: 50%;
        color: #8bc7d7;
        background: rgba(72, 154, 183, 0.12);
        font-weight: 800;
    }

    .cashier-deposit .empty-state-copy {
        flex: 1;
    }

    .cashier-deposit .empty-state-copy h2 {
        margin: 0;
        color: #e6f3fb;
        font-size: 13px;
        font-weight: 800;
    }

    .cashier-deposit .empty-state-copy p {
        margin: 5px 0 0;
        color: #8caec3;
        font-size: 11px;
        line-height: 1.5;
    }

    .cashier-deposit .bonus-section {
        padding: 18px 20px;
        border: 1px solid rgba(87, 152, 182, 0.14);
        border-radius: 14px;
        background:
            radial-gradient(80% 150% at 0% 0%, rgba(0, 255, 194, 0.055), transparent 72%),
            rgba(3, 25, 41, 0.54);
    }

    .cashier-deposit .section-gift {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 24px;
    }

    .cashier-deposit .bonus-heading {
        display: block;
    }

    .cashier-deposit .gift-input {
        flex: 0 1 420px;
        margin-top: 0;
    }

    @media only screen and (max-width: 840px) {
        .cashier-deposit .bot-deposit-header {
            flex-direction: column;
            align-items: stretch;
        }

        .cashier-deposit .bot-account-footer {
            flex-direction: column;
            align-items: stretch;
        }

        .cashier-deposit .bot-account-copy {
            width: 100%;
        }

        .cashier-deposit .bot-account-card {
            padding: 18px;
        }

        .cashier-deposit .section-gift {
            width: 100%;
            margin-top: 12px;
            margin-left: 0;
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
        }

        .cashier-deposit .bonus-section {
            padding: 16px;
        }

        .cashier-deposit .gift-input {
            width: 100%;
            flex-basis: auto;
        }
    }

    @media only screen and (max-width: 520px) {
        .cashier-deposit .bot-deposit-header {
            gap: 14px;
        }

        .cashier-deposit .bot-refresh {
            min-height: 38px;
            padding: 0 11px;
        }

        .cashier-deposit .bot-account-card {
            padding: 16px;
        }

        .cashier-deposit .bot-account-avatar {
            width: 42px;
            height: 42px;
            flex-basis: 42px;
            font-size: 15px;
        }

        .cashier-deposit .bot-account-text {
            font-size: 12px;
        }

        .cashier-deposit .bot-empty-state {
            align-items: flex-start;
            flex-wrap: wrap;
        }

        .cashier-deposit .bot-empty-state .bot-refresh {
            width: 100%;
        }
    }
</style>
