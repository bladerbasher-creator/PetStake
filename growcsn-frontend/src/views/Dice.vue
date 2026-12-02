<template>
    <section class="dice-page" aria-labelledby="dice-page-title">
        <div class="dice-container">
            <header class="dice-header">
                <div>
                    <div class="eyebrow"><span class="eyebrow-dot"></span> INSTANT GAME</div>
                    <h1 id="dice-page-title">HIGH <span>ROLLERS</span></h1>
                    <p>Pick your lucky sides. Roll the dice. Take your shot.</p>
                </div>
                <div class="dice-stats">
                    <div class="stat-card">
                        <span>WIN CHANCE</span>
                        <strong>{{ diceChance }}%</strong>
                    </div>
                    <div class="stat-card">
                        <span>WIN MULTIPLIER</span>
                        <strong>{{ diceMultiplierText }}x</strong>
                    </div>
                    <div class="stat-card stat-edge">
                        <span>HOUSE EDGE</span>
                        <strong>5%</strong>
                    </div>
                </div>
            </header>

            <div class="dice-layout">
                <section class="dice-table">
                    <div class="table-heading">
                        <div class="heading-label"><span class="status-light"></span> DICE TABLE</div>
                        <span class="heading-caption">SIX SIDES. ONE ROLL.</span>
                    </div>

                    <div class="dice-stage" v-bind:class="{ 'stage-win': lastGame && diceWon(lastGame), 'stage-miss': lastGame && !diceWon(lastGame), 'stage-rolling': rolling }">
                        <div class="stage-orbit orbit-one"></div>
                        <div class="stage-orbit orbit-two"></div>
                        <div class="stage-glow"></div>
                        <div class="dice-flight" v-bind:class="{ 'is-rolling': rolling }" v-on:animationend="diceAnimationEnd">
                            <div class="dice-cube" v-bind:class="[displayOutcome ? 'face-' + displayOutcome : '', { 'is-spinning': rolling }]">
                                <div
                                    v-for="face in diceFaces"
                                    v-bind:key="face"
                                    class="dice-side"
                                    v-bind:class="'side-' + face"
                                >
                                    <div class="pips" v-bind:class="'pips-' + face">
                                        <span v-for="pip in face" v-bind:key="pip" class="pip"></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="stage-shadow"></div>
                        <div class="stage-result" v-if="!rolling && lastGame">
                            <span class="result-label">{{ diceWon(lastGame) ? 'ON THE MONEY' : 'NOT THIS TIME' }}</span>
                            <strong>{{ lastGame.outcome }}</strong>
                        </div>
                        <div class="stage-prompt" v-else-if="!rolling">
                            <span class="prompt-dot"></span>
                            {{ lastGame ? 'READY FOR ANOTHER?' : 'PLACE A BET TO ROLL' }}
                        </div>
                        <div class="stage-prompt prompt-rolling" v-else>
                            <span class="prompt-dot"></span> ROLLING
                        </div>
                    </div>

                    <div class="result-banner" v-if="lastGame && !rolling" v-bind:class="{ 'banner-win': diceWon(lastGame), 'banner-miss': !diceWon(lastGame) }">
                        <div class="banner-icon">{{ diceWon(lastGame) ? '✦' : '↻' }}</div>
                        <div class="banner-copy">
                            <strong>{{ diceWon(lastGame) ? 'NICE ROLL!' : 'THE DICE HAD OTHER PLANS' }}</strong>
                            <span>Rolled {{ lastGame.outcome }} · You picked {{ lastGame.selectedFaces.join(', ') }}</span>
                        </div>
                        <div class="banner-payout">
                            <span>{{ diceWon(lastGame) ? 'PAYOUT' : 'BET LOST' }}</span>
                            <strong>{{ diceFormatValue(lastGame.payout) }}</strong>
                        </div>
                    </div>

                    <div class="history-panel">
                        <div class="history-heading">
                            <span>YOUR RECENT ROLLS</span>
                            <span class="history-live" v-if="diceHistory.length">{{ diceHistory.length }} LAST</span>
                        </div>
                        <div class="history-list" v-if="diceHistory.length">
                            <div
                                v-for="(roll, index) in diceHistory"
                                v-bind:key="roll._id || index"
                                class="history-result"
                                v-bind:class="{ 'history-hit': roll.won, 'history-miss': !roll.won }"
                            >{{ roll.outcome }}</div>
                        </div>
                        <div class="history-empty" v-else>Your rolls will show up here.</div>
                    </div>
                </section>

                <section class="bet-panel">
                    <div class="bet-panel-heading">
                        <div>
                            <span class="panel-kicker">MAKE YOUR MOVE</span>
                            <h2>Place your bet</h2>
                        </div>
                        <div class="panel-die">⚄</div>
                    </div>

                    <div class="bet-amount">
                        <label for="dice-bet-amount">BET AMOUNT</label>
                        <div class="amount-input">
                            <img src="@/assets/img/icons/coin.svg" alt="" />
                            <input
                                id="dice-bet-amount"
                                v-model="diceAmount"
                                type="text"
                                placeholder="0.00"
                                autocomplete="off"
                                v-bind:disabled="diceBusy"
                                v-on:input="diceValidateAmount"
                                v-on:change="diceFormatAmount"
                            />
                            <div class="amount-actions">
                                <button type="button" v-on:click="diceSetAmount('half')" v-bind:disabled="diceBusy">½</button>
                                <button type="button" v-on:click="diceSetAmount('double')" v-bind:disabled="diceBusy">2×</button>
                                <button type="button" v-on:click="diceSetAmount('max')" v-bind:disabled="diceBusy">MAX</button>
                            </div>
                        </div>
                    </div>

                    <div class="faces-heading">
                        <div>
                            <label>CHOOSE YOUR SIDES</label>
                            <span>Select one or more faces</span>
                        </div>
                        <button type="button" class="select-all" v-on:click="diceToggleAll" v-bind:disabled="diceBusy">
                            {{ selectedFaces.length === 6 ? 'CLEAR' : 'SELECT ALL' }}
                        </button>
                    </div>

                    <div class="face-picker">
                        <button
                            v-for="face in diceFaces"
                            v-bind:key="face"
                            type="button"
                            class="face-option"
                            v-bind:class="{ 'face-selected': selectedFaces.includes(face) }"
                            v-bind:aria-pressed="selectedFaces.includes(face)"
                            v-bind:disabled="diceBusy"
                            v-on:click="diceToggleFace(face)"
                        >
                            <span class="face-number">{{ face }}</span>
                            <span class="face-check" v-if="selectedFaces.includes(face)">✓</span>
                        </button>
                    </div>

                    <div class="bet-summary">
                        <div><span>YOUR PICK</span><strong>{{ diceSelectionLabel }}</strong></div>
                        <div><span>WIN CHANCE</span><strong>{{ diceChance }}%</strong></div>
                        <div class="summary-payout"><span>POTENTIAL PAYOUT</span><strong>{{ dicePayoutText }}</strong></div>
                    </div>

                    <button
                        type="button"
                        class="roll-button"
                        v-bind:disabled="diceBusy"
                        v-on:click="diceBetButton"
                    >
                        <span v-if="rolling" class="button-spinner"></span>
                        <span v-else>{{ socketSendLoading === 'DiceBet' ? 'PLACING BET...' : 'ROLL THE DICE' }}</span>
                        <span v-if="!diceBusy" class="button-arrow">↗</span>
                    </button>

                    <p class="bet-footnote">
                        <span>ⓘ</span>
                        <span class="footnote-copy">Results use your active provably fair seed.</span>
                        <button type="button" v-on:click="diceFairnessButton">VIEW FAIRNESS</button>
                    </p>
                </section>
            </div>
        </div>

        <Bets />
    </section>
</template>

<script>
    import { mapActions, mapGetters } from 'vuex';
    import { formatBetAmountInput, parseBetAmount, sanitizeBetAmountInput } from '@/utils/betAmount';
    import Bets from '@/components/bets/Bets';
    import formatAmount from '../formatAmount';

    export default {
        name: 'Dice',
        components: {
            Bets
        },
        metaInfo: {
            title: 'Dice - GrowCSN'
        },
        data() {
            return {
                diceAmount: null,
                selectedFaces: [6],
                diceFaces: [1, 2, 3, 4, 5, 6],
                rolling: false,
                displayOutcome: null,
                lastGame: null,
                diceHistory: [],
                rollTimeout: null
            }
        },
        computed: {
            ...mapGetters(['authUser', 'socketSendLoading', 'socketDice', 'diceGame']),
            diceBusy() {
                return this.rolling || this.socketSendLoading !== null;
            },
            diceMultiplier() {
                return this.selectedFaces.length ? Math.floor(570 / this.selectedFaces.length) : 0;
            },
            diceMultiplierText() {
                return (this.diceMultiplier / 100).toFixed(2);
            },
            diceChance() {
                return ((this.selectedFaces.length / 6) * 100).toFixed(1);
            },
            diceSelectionLabel() {
                return this.selectedFaces.length ? this.selectedFaces.slice().sort((a, b) => a - b).join(' · ') : 'None';
            },
            dicePayoutText() {
                const amount = parseBetAmount(this.diceAmount);
                return this.diceFormatValue(amount !== null ? Math.floor(amount * this.diceMultiplier / 100) : 0);
            }
        },
        watch: {
            diceGame(game) {
                if(game === null) { return; }

                this.lastGame = game;
                this.displayOutcome = game.outcome;
                this.rolling = true;
                clearTimeout(this.rollTimeout);
                this.rollTimeout = setTimeout(() => this.diceFinishRoll(game), 3800);
            }
        },
        methods: {
            ...mapActions([
                'diceClearGame',
                'diceFinalizeBetBalance',
                'diceSendBetSocket',
                'notificationShow',
                'modalsSetShow',
                'socketConnectDice',
                'socketDisconnectDice'
            ]),
            diceAnimationEnd(event) {
                if(event.target !== event.currentTarget || event.animationName !== 'dice-flight') { return; }
                this.diceFinishRoll(this.lastGame);
            },
            diceFinishRoll(game) {
                if(!this.rolling || game === null || this.lastGame === null || this.lastGame._id !== game._id) { return; }

                clearTimeout(this.rollTimeout);
                this.displayOutcome = game.outcome;
                this.rolling = false;
                this.diceHistory.unshift({
                    _id: game._id,
                    outcome: game.outcome,
                    won: this.diceWon(game)
                });
                this.diceHistory = this.diceHistory.slice(0, 8);
                this.diceFinalizeBetBalance(game._id);
            },
            diceFormatValue(value) {
                return formatAmount(value || 0);
            },
            diceValidateAmount() {
                this.diceAmount = sanitizeBetAmountInput(this.diceAmount);
            },
            diceFormatAmount() {
                const amount = parseBetAmount(this.diceAmount);
                if(amount !== null) {
                    this.diceAmount = formatBetAmountInput(amount);
                }
            },
            diceSetAmount(action) {
                let amount = parseBetAmount(this.diceAmount) || 0;
                if(action === 'half') {
                    amount = Math.floor(amount / 2);
                } else if(action === 'double') {
                    amount = Math.floor(amount * 2);
                } else if(action === 'max' && this.authUser.user !== null) {
                    amount = Math.min(this.authUser.user.balance, 150000000000000);
                }

                this.diceAmount = formatBetAmountInput(amount);
            },
            diceToggleFace(face) {
                if(this.selectedFaces.includes(face)) {
                    this.selectedFaces = this.selectedFaces.filter((selected) => selected !== face);
                } else {
                    this.selectedFaces = this.selectedFaces.concat(face);
                }
            },
            diceToggleAll() {
                this.selectedFaces = this.selectedFaces.length === 6 ? [] : this.diceFaces.slice();
            },
            diceWon(game) {
                return game.selectedFaces.includes(game.outcome);
            },
            diceFairnessButton() {
                if(this.authUser.user === null) {
                    this.notificationShow({ type: 'error', message: 'Please sign in to view your active seed.' });
                    return;
                }

                this.modalsSetShow('FairSeed');
            },
            diceBetButton() {
                if(this.diceBusy) { return; }
                if(this.authUser.user === null) {
                    this.notificationShow({ type: 'error', message: 'Please sign in to perform this action.' });
                    return;
                }

                const amount = parseBetAmount(this.diceAmount);
                if(amount === null || amount <= 0) {
                    this.notificationShow({ type: 'error', message: 'Your entered bet amount is invalid.' });
                    return;
                }
                if(this.selectedFaces.length === 0) {
                    this.notificationShow({ type: 'error', message: 'Choose at least one dice face.' });
                    return;
                }
                if(this.socketDice === null || this.socketDice.connected !== true) {
                    this.notificationShow({ type: 'error', message: 'Dice is connecting. Please try again in a moment.' });
                    return;
                }

                this.diceSendBetSocket({
                    amount,
                    selectedFaces: this.selectedFaces.slice()
                });
            }
        },
        created() {
            this.diceClearGame();
            this.socketConnectDice();
        },
        beforeRouteLeave(to, from, next) {
            clearTimeout(this.rollTimeout);
            this.diceFinalizeBetBalance();
            this.socketDisconnectDice();
            this.diceClearGame();
            next();
        },
        beforeDestroy() {
            clearTimeout(this.rollTimeout);
            this.diceFinalizeBetBalance();
            this.socketDisconnectDice();
        }
    }
</script>

<style scoped>
    .dice-page {
        width: 100%;
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 45px 10px;
        color: #eaf5ff;
    }

    .dice-container {
        width: min(1120px, 100%);
        box-sizing: border-box;
        padding: 26px;
        border: 1px solid rgba(32, 90, 124, .34);
        border-radius: 25px;
        background:
            radial-gradient(163.2% 163.2% at 50% -31.45%, rgba(0, 194, 255, .13) 0%, rgba(0, 0, 0, 0) 100%),
            linear-gradient(255deg, #07263d 0%, #07243a 100%);
        box-shadow: 0 4px 10px rgba(7, 26, 41, .25);
    }

    .dice-page > .bets {
        width: 1050px;
        max-width: 100%;
        margin-top: 40px;
    }

    .dice-header {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 30px;
        margin-bottom: 27px;
    }

    .eyebrow,
    .heading-label,
    .panel-kicker,
    .bet-amount label,
    .faces-heading label,
    .bet-summary span,
    .stat-card span,
    .history-heading,
    .banner-payout span {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 1.4px;
    }

    .eyebrow {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #75a3c4;
    }

    .eyebrow-dot,
    .status-light,
    .prompt-dot {
        width: 7px;
        height: 7px;
        display: inline-block;
        border-radius: 50%;
        background: #00e9ad;
        box-shadow: 0 0 12px rgba(0, 233, 173, .8);
    }

    .dice-header h1 {
        margin-top: 9px;
        font-size: clamp(30px, 5vw, 46px);
        line-height: 1;
        font-weight: 900;
        letter-spacing: -1.5px;
        color: #f5fbff;
    }

    .dice-header h1 span {
        color: #00e6aa;
    }

    .dice-header p {
        margin-top: 10px;
        color: #7898b2;
        font-family: 'Open Sans', sans-serif;
        font-size: 13px;
    }

    .dice-stats {
        display: flex;
        gap: 9px;
    }

    .stat-card {
        min-width: 105px;
        padding: 12px 14px;
        border: 1px solid rgba(47, 105, 139, .22);
        border-radius: 8px;
        background: rgba(5, 34, 55, .72);
    }

    .stat-card span {
        display: block;
        color: #61829d;
        font-size: 8px;
        letter-spacing: 1px;
        white-space: nowrap;
    }

    .stat-card strong {
        display: block;
        margin-top: 5px;
        color: #00e6aa;
        font-size: 18px;
        font-weight: 900;
    }

    .stat-edge strong {
        color: #b6cadd;
    }

    .dice-layout {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(330px, .85fr);
        align-items: stretch;
        gap: 18px;
    }

    .dice-table,
    .bet-panel {
        min-width: 0;
        overflow: hidden;
        border: 1px solid rgba(32, 90, 124, .4);
        border-radius: 13px;
        background: linear-gradient(150deg, rgba(7, 42, 67, .92), rgba(3, 27, 46, .96));
        box-shadow: 0 16px 55px rgba(0, 0, 0, .18), inset 0 1px rgba(143, 204, 236, .035);
    }

    .table-heading {
        height: 56px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 21px;
        border-bottom: 1px solid rgba(38, 91, 123, .24);
    }

    .heading-label {
        display: flex;
        align-items: center;
        gap: 9px;
        color: #c9ddec;
    }

    .status-light {
        width: 6px;
        height: 6px;
    }

    .heading-caption {
        color: #54758e;
        font-size: 9px;
        font-weight: 700;
        letter-spacing: 1px;
    }

    .dice-stage {
        min-height: 380px;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        perspective: 900px;
        background:
            radial-gradient(ellipse at 50% 44%, rgba(0, 233, 173, .09) 0%, rgba(0, 233, 173, 0) 47%),
            linear-gradient(180deg, rgba(3, 25, 41, .15), rgba(2, 21, 36, .55));
    }

    .stage-orbit {
        width: 270px;
        height: 100px;
        position: absolute;
        top: 45%;
        left: 50%;
        border: 1px solid rgba(52, 126, 158, .12);
        border-radius: 50%;
        transform: translate(-50%, -50%) rotate(-18deg);
    }

    .orbit-two {
        width: 340px;
        height: 150px;
        transform: translate(-50%, -50%) rotate(24deg);
        border-color: rgba(0, 233, 173, .06);
    }

    .stage-glow {
        width: 170px;
        height: 170px;
        position: absolute;
        top: 39%;
        left: 50%;
        border-radius: 50%;
        background: rgba(0, 227, 169, .1);
        filter: blur(40px);
        transform: translate(-50%, -50%);
    }

    .stage-rolling .stage-glow {
        opacity: .8;
        animation: glow-pulse 1.1s ease-in-out infinite;
    }

    .dice-flight {
        width: 156px;
        height: 156px;
        position: relative;
        z-index: 2;
        display: grid;
        place-items: center;
        transform-style: preserve-3d;
    }

    .dice-flight.is-rolling {
        animation: dice-flight 3.4s cubic-bezier(.16, .7, .24, 1) both;
    }

    .dice-cube {
        --dice-end-x: -15deg;
        --dice-end-y: -24deg;
        width: 120px;
        height: 120px;
        position: relative;
        transform-style: preserve-3d;
        transform: rotateX(-15deg) rotateY(-24deg);
        transition: transform .45s cubic-bezier(.16, .84, .24, 1);
    }

    .dice-cube.is-spinning {
        animation: dice-spin 3.2s linear both;
    }

    .dice-side {
        width: 120px;
        height: 120px;
        position: absolute;
        display: grid;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, .98);
        border-radius: 24px;
        background:
            radial-gradient(ellipse at 28% 18%, rgba(255, 255, 255, .96), transparent 42%),
            linear-gradient(145deg, #ffffff 0%, #effbf5 48%, #c2dfd2 100%);
        box-shadow:
            inset 0 0 0 3px rgba(255, 255, 255, .82),
            inset 0 -12px 18px rgba(40, 113, 87, .18),
            0 8px 18px rgba(0, 0, 0, .2);
        backface-visibility: hidden;
    }

    .dice-side::before {
        content: '';
        position: absolute;
        inset: 7px;
        border: 1px solid rgba(255, 255, 255, .72);
        border-radius: 17px;
        box-shadow: inset 0 1px 3px rgba(255, 255, 255, .42);
        pointer-events: none;
    }

    .side-1 { transform: translateZ(60px); }
    .side-2 { transform: rotateX(-90deg) translateZ(60px); }
    .side-3 { transform: rotateY(90deg) translateZ(60px); }
    .side-4 { transform: rotateY(-90deg) translateZ(60px); }
    .side-5 { transform: rotateX(90deg) translateZ(60px); }
    .side-6 { transform: rotateY(180deg) translateZ(60px); }

    .face-1 { --dice-end-x: -15deg; --dice-end-y: -24deg; transform: rotateX(-15deg) rotateY(-24deg); }
    .face-2 { --dice-end-x: 75deg; --dice-end-y: -24deg; transform: rotateX(75deg) rotateY(-24deg); }
    .face-3 { --dice-end-x: -15deg; --dice-end-y: -114deg; transform: rotateX(-15deg) rotateY(-114deg); }
    .face-4 { --dice-end-x: -15deg; --dice-end-y: 66deg; transform: rotateX(-15deg) rotateY(66deg); }
    .face-5 { --dice-end-x: -105deg; --dice-end-y: -24deg; transform: rotateX(-105deg) rotateY(-24deg); }
    .face-6 { --dice-end-x: -15deg; --dice-end-y: 156deg; transform: rotateX(-15deg) rotateY(156deg); }

    .pips {
        width: 82px;
        height: 82px;
        position: relative;
        z-index: 1;
        display: grid;
        grid-template: repeat(3, 1fr) / repeat(3, 1fr);
        place-items: center;
    }

    .pip {
        width: 17px;
        height: 17px;
        display: none;
        border-radius: 50%;
        background: radial-gradient(circle at 32% 25%, #2e806a 0%, #0b493d 66%, #06382f 100%);
        box-shadow:
            inset 0 3px 4px rgba(0, 0, 0, .42),
            inset 0 -1px 1px rgba(255, 255, 255, .16),
            0 1px 0 rgba(255, 255, 255, .76);
    }

    .pips-1 .pip:nth-child(1) { display: block; grid-area: 2 / 2; }
    .pips-2 .pip:nth-child(1) { display: block; grid-area: 1 / 1; }
    .pips-2 .pip:nth-child(2) { display: block; grid-area: 3 / 3; }
    .pips-3 .pip:nth-child(1) { display: block; grid-area: 1 / 1; }
    .pips-3 .pip:nth-child(2) { display: block; grid-area: 2 / 2; }
    .pips-3 .pip:nth-child(3) { display: block; grid-area: 3 / 3; }
    .pips-4 .pip:nth-child(1) { display: block; grid-area: 1 / 1; }
    .pips-4 .pip:nth-child(2) { display: block; grid-area: 1 / 3; }
    .pips-4 .pip:nth-child(3) { display: block; grid-area: 3 / 1; }
    .pips-4 .pip:nth-child(4) { display: block; grid-area: 3 / 3; }
    .pips-5 .pip:nth-child(1) { display: block; grid-area: 1 / 1; }
    .pips-5 .pip:nth-child(2) { display: block; grid-area: 1 / 3; }
    .pips-5 .pip:nth-child(3) { display: block; grid-area: 2 / 2; }
    .pips-5 .pip:nth-child(4) { display: block; grid-area: 3 / 1; }
    .pips-5 .pip:nth-child(5) { display: block; grid-area: 3 / 3; }
    .pips-6 .pip:nth-child(1) { display: block; grid-area: 1 / 1; }
    .pips-6 .pip:nth-child(2) { display: block; grid-area: 1 / 3; }
    .pips-6 .pip:nth-child(3) { display: block; grid-area: 2 / 1; }
    .pips-6 .pip:nth-child(4) { display: block; grid-area: 2 / 3; }
    .pips-6 .pip:nth-child(5) { display: block; grid-area: 3 / 1; }
    .pips-6 .pip:nth-child(6) { display: block; grid-area: 3 / 3; }

    .stage-shadow {
        width: 142px;
        height: 28px;
        position: absolute;
        top: 70%;
        left: 50%;
        border-radius: 50%;
        background: rgba(0, 0, 0, .48);
        filter: blur(15px);
        transform: translateX(-50%);
    }

    .stage-rolling .stage-shadow {
        animation: dice-shadow 3.4s ease both;
    }

    .stage-prompt {
        position: absolute;
        bottom: 23px;
        display: flex;
        align-items: center;
        gap: 9px;
        color: #698ba3;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 1.35px;
    }

    .prompt-dot {
        width: 6px;
        height: 6px;
        background: #698ba3;
        box-shadow: none;
    }

    .prompt-rolling .prompt-dot {
        background: #00e6aa;
        box-shadow: 0 0 10px #00e6aa;
        animation: pulse 1s infinite;
    }

    .stage-result {
        position: absolute;
        right: 24px;
        top: 22px;
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .result-label {
        color: #7799b0;
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 1px;
    }

    .stage-result strong {
        width: 32px;
        height: 32px;
        display: grid;
        place-items: center;
        border-radius: 8px;
        background: rgba(0, 233, 173, .12);
        color: #00e6aa;
        font-size: 17px;
    }

    .stage-miss .stage-result strong {
        color: #ff8291;
        background: rgba(255, 91, 112, .12);
    }

    .result-banner {
        min-height: 68px;
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 0 18px 16px;
        padding: 11px 14px;
        border: 1px solid rgba(0, 233, 173, .2);
        border-radius: 9px;
        background: rgba(0, 233, 173, .055);
    }

    .banner-miss {
        border-color: rgba(255, 91, 112, .17);
        background: rgba(255, 91, 112, .045);
    }

    .banner-icon {
        width: 34px;
        height: 34px;
        display: grid;
        flex: 0 0 34px;
        place-items: center;
        border-radius: 8px;
        color: #00e6aa;
        background: rgba(0, 233, 173, .12);
        font-size: 18px;
    }

    .banner-miss .banner-icon { color: #ff8291; background: rgba(255, 91, 112, .1); }
    .banner-copy { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .banner-copy strong { color: #d7fff2; font-size: 11px; font-weight: 900; letter-spacing: .5px; }
    .banner-copy span { overflow: hidden; color: #7799b0; font-family: 'Open Sans', sans-serif; font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
    .banner-payout { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; margin-left: auto; }
    .banner-payout span { color: #61829d; font-size: 8px; }
    .banner-payout strong { color: #00e6aa; font-size: 15px; font-weight: 900; white-space: nowrap; }
    .banner-miss .banner-payout strong { color: #ff8291; }

    .history-panel {
        min-height: 104px;
        padding: 18px 21px 20px;
        border-top: 1px solid rgba(38, 91, 123, .24);
    }

    .history-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        color: #91acc1;
        font-size: 9px;
        letter-spacing: 1px;
    }

    .history-live {
        color: #51738c;
        font-size: 8px;
    }

    .history-list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 14px;
    }

    .history-result {
        width: 31px;
        height: 31px;
        display: grid;
        place-items: center;
        border: 1px solid rgba(255, 91, 112, .22);
        border-radius: 8px;
        color: #ff8a98;
        background: rgba(255, 91, 112, .07);
        font-size: 12px;
        font-weight: 800;
    }

    .history-result.history-hit {
        border-color: rgba(0, 233, 173, .25);
        color: #00e6aa;
        background: rgba(0, 233, 173, .08);
    }

    .history-empty {
        margin-top: 13px;
        color: #53738b;
        font-family: 'Open Sans', sans-serif;
        font-size: 11px;
    }

    .bet-panel {
        padding: 22px;
    }

    .bet-panel-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 24px;
    }

    .panel-kicker {
        color: #00c995;
        font-size: 8px;
    }

    .bet-panel h2 {
        margin-top: 5px;
        color: #edf7ff;
        font-size: 20px;
        font-weight: 900;
        letter-spacing: -.3px;
    }

    .panel-die {
        width: 40px;
        height: 40px;
        display: grid;
        place-items: center;
        border: 1px solid rgba(0, 233, 173, .2);
        border-radius: 10px;
        color: #00e6aa;
        background: rgba(0, 233, 173, .08);
        font-size: 24px;
    }

    .bet-amount label,
    .faces-heading label {
        display: block;
        color: #82a2b9;
        font-size: 9px;
        letter-spacing: 1px;
    }

    .amount-input {
        height: 48px;
        position: relative;
        display: flex;
        align-items: center;
        margin-top: 9px;
        padding: 0 9px 0 13px;
        border: 1px solid rgba(46, 103, 134, .35);
        border-radius: 7px;
        background: #041f34;
    }

    .amount-input img {
        width: 17px;
        height: 17px;
        flex: 0 0 17px;
        margin-right: 9px;
    }

    .amount-input input {
        width: 100%;
        min-width: 45px;
        height: 100%;
        color: #e8f7ff;
        background: transparent;
        font-size: 14px;
        font-weight: 800;
    }

    .amount-input input::placeholder { color: #476980; }

    .amount-actions {
        display: flex;
        gap: 4px;
        margin-left: 7px;
    }

    .amount-actions button {
        min-width: 32px;
        height: 28px;
        padding: 0 6px;
        border-radius: 5px;
        color: #91adc1;
        background: #123954;
        font-size: 10px;
        font-weight: 800;
        transition: .15s ease;
    }

    .amount-actions button:hover:not(:disabled) { color: #fff; background: #1c4d6c; }
    .amount-actions button:disabled { opacity: .5; }

    .faces-heading {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        margin-top: 22px;
    }

    .faces-heading span {
        display: block;
        margin-top: 5px;
        color: #5e819a;
        font-family: 'Open Sans', sans-serif;
        font-size: 10px;
    }

    .select-all {
        padding: 4px 0;
        color: #00ce9a;
        font-size: 8px;
        font-weight: 900;
        letter-spacing: .8px;
    }

    .face-picker {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 8px;
        margin-top: 12px;
    }

    .face-option {
        height: 57px;
        position: relative;
        display: grid;
        place-items: center;
        border: 1px solid rgba(48, 101, 132, .34);
        border-radius: 8px;
        color: #98b3c6;
        background: linear-gradient(145deg, rgba(12, 49, 75, .88), rgba(6, 34, 56, .9));
        transition: transform .15s ease, border-color .15s ease, background .15s ease, box-shadow .15s ease;
    }

    .face-option:hover:not(:disabled) { transform: translateY(-2px); border-color: rgba(0, 233, 173, .48); }
    .face-option.face-selected {
        border-color: rgba(0, 233, 173, .65);
        color: #f0fff9;
        background: linear-gradient(145deg, rgba(0, 192, 139, .25), rgba(4, 79, 74, .48));
        box-shadow: inset 0 0 16px rgba(0, 233, 173, .08), 0 0 13px rgba(0, 233, 173, .055);
    }

    .face-option:disabled { cursor: not-allowed; opacity: .65; }
    .face-number { font-size: 20px; font-weight: 900; }

    .face-check {
        width: 14px;
        height: 14px;
        position: absolute;
        top: 4px;
        right: 4px;
        display: grid;
        place-items: center;
        border-radius: 50%;
        color: #04261f;
        background: #00e6aa;
        font-size: 9px;
        font-weight: 900;
    }

    .bet-summary {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px 10px;
        margin-top: 20px;
        padding: 13px 14px;
        border: 1px solid rgba(41, 90, 119, .28);
        border-radius: 8px;
        background: rgba(2, 23, 39, .55);
    }

    .bet-summary div { display: flex; flex-direction: column; gap: 5px; }
    .bet-summary span { color: #5e8098; font-size: 8px; letter-spacing: .9px; }
    .bet-summary strong { overflow: hidden; color: #dbeaf4; font-size: 12px; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; }
    .bet-summary .summary-payout { grid-column: 1 / -1; flex-direction: row; align-items: center; justify-content: space-between; padding-top: 10px; border-top: 1px solid rgba(41, 90, 119, .25); }
    .bet-summary .summary-payout strong { color: #00e6aa; font-size: 16px; }

    .roll-button {
        width: 100%;
        height: 51px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        margin-top: 15px;
        border-radius: 7px;
        color: #03271e;
        background: linear-gradient(105deg, #00d9a2 0%, #00f1b3 52%, #00c989 100%);
        box-shadow: 0 5px 22px rgba(0, 218, 160, .16);
        font-size: 13px;
        font-weight: 900;
        letter-spacing: 1px;
        transition: .18s ease;
    }

    .roll-button:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.08); box-shadow: 0 8px 26px rgba(0, 218, 160, .24); }
    .roll-button:active:not(:disabled) { transform: scale(.99); }
    .roll-button:disabled { cursor: wait; opacity: .72; }
    .button-arrow { margin-left: auto; margin-right: 14px; font-size: 17px; }
    .button-spinner { width: 17px; height: 17px; border: 2px solid rgba(3, 39, 30, .28); border-top-color: #03271e; border-radius: 50%; animation: spin .7s linear infinite; }

    .bet-footnote {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        margin-top: 13px;
        color: #597a91;
        font-family: 'Open Sans', sans-serif;
        font-size: 9px;
        line-height: 1.5;
    }

    .bet-footnote span { color: #00c995; font-weight: 800; }
    .bet-footnote .footnote-copy { color: #597a91; font-weight: 400; }
    .bet-footnote button { margin-left: auto; color: #00c995; font-size: 8px; font-weight: 900; letter-spacing: .6px; white-space: nowrap; }

    @keyframes dice-flight {
        0% { transform: translateY(0) scale(.94); }
        12% { transform: translateY(-24px) scale(1.02); }
        28% { transform: translateY(-142px) scale(1.08); }
        42% { transform: translateY(-166px) scale(1.08); }
        56% { transform: translateY(-138px) scale(1.04); }
        76% { transform: translateY(-54px) scale(1); }
        88% { transform: translateY(2px) scale(.98); }
        94% { transform: translateY(-6px) scale(1.015); }
        100% { transform: translateY(0) scale(1); }
    }

    @keyframes dice-spin {
        0% { transform: rotateX(-15deg) rotateY(-24deg) rotateZ(0deg); }
        16% { transform: rotateX(calc(var(--dice-end-x) + 360deg)) rotateY(calc(var(--dice-end-y) + 360deg)) rotateZ(60deg); }
        34% { transform: rotateX(calc(var(--dice-end-x) + 720deg)) rotateY(calc(var(--dice-end-y) + 720deg)) rotateZ(140deg); }
        53% { transform: rotateX(calc(var(--dice-end-x) + 900deg)) rotateY(calc(var(--dice-end-y) + 900deg)) rotateZ(190deg); }
        72% { transform: rotateX(calc(var(--dice-end-x) + 1008deg)) rotateY(calc(var(--dice-end-y) + 1008deg)) rotateZ(280deg); }
        84% { transform: rotateX(calc(var(--dice-end-x) + 1044deg)) rotateY(calc(var(--dice-end-y) + 1044deg)) rotateZ(320deg); }
        92% {
            transform: rotateX(calc(var(--dice-end-x) + 1068deg)) rotateY(calc(var(--dice-end-y) + 1068deg)) rotateZ(350deg);
            animation-timing-function: cubic-bezier(.16, .76, .24, 1);
        }
        100% { transform: rotateX(calc(var(--dice-end-x) + 1080deg)) rotateY(calc(var(--dice-end-y) + 1080deg)) rotateZ(360deg); }
    }

    @keyframes dice-shadow {
        0%, 100% { opacity: .48; transform: translateX(-50%) scale(1); }
        28%, 42% { opacity: .16; transform: translateX(-50%) scale(.48); }
        76% { opacity: .34; transform: translateX(-50%) scale(.82); }
        88% { opacity: .56; transform: translateX(-50%) scale(1.04, .8); }
        94% { opacity: .42; transform: translateX(-50%) scale(.94, 1.04); }
    }

    @keyframes glow-pulse {
        0%, 100% { opacity: .55; transform: translate(-50%, -50%) scale(.92); }
        50% { opacity: 1; transform: translate(-50%, -50%) scale(1.12); }
    }

    @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: .35; }
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    @media (max-width: 920px) {
        .dice-container { padding: 20px; }
        .dice-header { align-items: flex-start; flex-direction: column; }
        .dice-layout { grid-template-columns: 1fr; }
        .dice-stats { width: 100%; }
        .stat-card { flex: 1; }
        .bet-panel { order: 2; }
    }

    @media (max-width: 950px) {
        .dice-page { padding-bottom: 443px; }
        .dice-container { width: 100%; }
    }

    @media (max-width: 520px) {
        .dice-page { padding: 25px 10px 443px; }
        .dice-container { padding: 14px; border-radius: 17px; }
        .dice-header { gap: 20px; }
        .dice-header h1 { font-size: 34px; }
        .dice-header p { font-size: 11px; }
        .dice-stats { gap: 6px; }
        .stat-card { min-width: 0; padding: 10px 8px; }
        .stat-card span { font-size: 7px; letter-spacing: .6px; }
        .stat-card strong { font-size: 15px; }
        .dice-stage { min-height: 300px; }
        .bet-panel { padding: 17px 14px; }
        .face-picker { gap: 5px; }
        .face-option { height: 51px; }
        .face-number { font-size: 18px; }
        .amount-actions { gap: 3px; }
        .amount-actions button { min-width: 28px; padding: 0 4px; font-size: 9px; }
        .result-banner { margin: 0 10px 12px; padding: 10px; }
        .banner-copy strong { font-size: 9px; }
        .banner-copy span { font-size: 9px; }
        .banner-payout strong { font-size: 12px; }
    }

    @media (prefers-reduced-motion: reduce) {
        .dice-flight.is-rolling,
        .dice-cube.is-spinning,
        .stage-rolling .stage-shadow,
        .stage-rolling .stage-glow { animation-duration: .01ms; }
        .dice-cube, .face-option, .roll-button { transition-duration: .01ms; }
    }
</style>
