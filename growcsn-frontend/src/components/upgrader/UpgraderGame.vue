<template>
    <div class="upgrader-game">
        <div class="game-controls">
            <div class="controls-title">USE YOUR BALANCE TO UPGRADE</div>
            <div class="controls-amount">
                <div class="amount-input">
                    <input v-model="upgraderAmount" v-on:input="upgraderValidateInput" v-on:change="upgraderFormatInput" type="text" placeholder="BET AMOUNT" aria-describedby="upgrader-amount-limits" />
                    <img src="@/assets/img/icons/coin.svg" alt="icon" />
                    <div class="input-buttons">
                        <button v-on:click="upgraderSetAmount('1/2')">
                            <div class="button-inner">1/2</div>
                        </button>
                        <button v-on:click="upgraderSetAmount('2x')">
                            <div class="button-inner">2x</div>
                        </button>
                        <button v-on:click="upgraderSetAmount('max')">
                            <div class="button-inner">MAX</div>
                        </button>
                    </div>
                </div>
                <input v-model="upgraderSliderAmount" type="range" min="10000000" max="200000000000" step="1000000" v-bind:style="{
                    'background-image': '-webkit-gradient(linear, left top, right top, color-stop(' + upgraderGetPercentageAmount + '%, #164368), color-stop(' + upgraderGetPercentageAmount + '%, rgba(0, 0, 0, 0.35)))' 
                }">
                <div id="upgrader-amount-limits" class="amount-limits">
                    <span>MIN 10M GEMS</span>
                    <span>MAX 200B GEMS</span>
                </div>
            </div>
            <button v-on:click="upgraderFairButton()" class="button-fair">
                <div class="button-inner">
                    <svg width="12" height="15" viewBox="0 0 12 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M12.0001 2.30199V3.8031H10.941C9.76198 3.80425 8.60479 3.48508 7.59306 2.87967L6.25388 2.07004C6.17599 2.02293 6.0867 1.99803 5.99567 1.99803C5.90465 1.99803 5.81535 2.02293 5.73747 2.07004L4.40266 2.8753C3.39067 3.48009 2.23365 3.79922 1.05471 3.79872H3.60219e-10V2.30199C-5.0177e-06 2.16926 0.0524184 2.04191 0.145859 1.94765C0.239299 1.85339 0.36619 1.79986 0.49891 1.7987H1.05909C2.32857 1.79901 3.574 1.45247 4.66087 0.796506L6.00005 0L7.33485 0.800882C8.42243 1.45521 9.6674 1.80162 10.9366 1.80308H11.5012C11.6328 1.80533 11.7584 1.85862 11.8515 1.9517C11.9446 2.04478 11.9979 2.17037 12.0001 2.30199Z" />
                        <path fill-rule="evenodd" clip-rule="evenodd" d="M10.941 4.81404C9.58091 4.8134 8.2466 4.44276 7.08102 3.74182L6.00005 3.08536L4.91908 3.72869C3.75456 4.43362 2.42034 4.80878 1.05909 4.81404H0V6.12696C0.00306513 7.64623 0.438442 9.13326 1.25526 10.4143C2.07207 11.6953 3.23659 12.7174 4.61273 13.3612L6.00005 14.0045L7.37862 13.3612C8.75673 12.7191 9.92335 11.6976 10.7418 10.4164C11.5603 9.13521 11.9968 7.64729 12.0001 6.12696V4.81404H10.941ZM6.25388 9.19044C6.16095 9.27977 6.03705 9.32966 5.90815 9.32966C5.77924 9.32966 5.65534 9.27977 5.56241 9.19044L4.16196 7.78999L4.86656 7.08539L5.9169 8.13135L7.66746 6.38079L8.37206 7.08539L6.25388 9.19044Z" />
                    </svg>
                    FAIRNESS
                </div>
            </button>
        </div>
        <div class="game-mid">
            <div class="mid-spinner">
                <div class="spinner-graph">
                    <svg width="280px" height="280px" viewBox="0 0 32.75 32.75" xmlns="http://www.w3.org/2000/svg">
                        <circle class="spinner-track" cx="16.365" cy="16.365" r="15.91549430918954"></circle>
                        <circle
                            v-if="upgraderChance > 0"
                            class="spinner-chance"
                            cx="16.365"
                            cy="16.365"
                            r="15.91549430918954"
                            v-bind:stroke-dasharray="upgraderChance + ' ' + (100 - upgraderChance)"
                            v-bind:transform="upgraderChanceArcTransform"
                        ></circle>
                    </svg>
                </div>
                <div class="wheel-pointer-orbit" v-bind:style="upgraderArrowStyle">
                    <div class="wheel-pointer" aria-hidden="true"></div>
                </div>
                <div class="spinner-inner">
                    CHANCE
                    <div class="inner-chance">
                        {{ upgraderChance.toFixed(2) }}<span>%</span>
                    </div>
                    <div class="inner-tickets">{{ upgraderChanceMessage }}</div>
                    <div v-if="upgraderGame && !upgraderIsSpinning && !upgraderIsLanding" class="inner-result" aria-live="polite">
                        LAST ROLL {{ (upgraderGame.outcome / 100000).toFixed(5) }} · {{ upgraderGame.payout > 0 ? 'WON' : 'LOST' }}
                    </div>
                </div>
            </div>
            <button v-on:click="upgraderToggleButton()" class="button-toggle" v-bind:class="{ 'button-under': upgraderMode === 'under' }">
                <IconUpgraderModeGradient />
                <span>ROLL</span>
                {{upgraderMode.toUpperCase()}}
            </button>
            <button class="button-upgrade" type="button" v-bind:disabled="!upgraderCanBet" v-on:click="upgraderSendBet()">
                <div class="button-inner">
                    <IconUpgraderGradient />
                    <IconUpgraderGradient />
                    <span>{{ socketSendLoading === 'UpgraderBet' || upgraderIsSpinning || upgraderIsLanding ? 'SPINNING...' : 'UPGRADE' }}</span>
                </div>
            </button>
        </div>
        <div class="game-items">
            <div class="items-title">
                <span>SELECT PETS TO UPGRADE</span>
                <span class="items-count">{{ upgraderSelected.length }} / 10</span>
            </div>
            <div
                v-if="upgraderSelected.length > 0"
                class="items-selected"
                v-bind:class="{ 'items-selected-single': upgraderSelected.length === 1 }"
            >
                <button
                    v-for="pet in upgraderSelected"
                    v-bind:key="pet._id"
                    class="selected-pet"
                    type="button"
                    v-bind:aria-label="'Remove ' + pet.name"
                    v-on:click="upgraderToggleSelected(pet)"
                >
                    <span class="selected-pet-remove" aria-hidden="true">×</span>
                    <img v-bind:src="localPetImage(pet.image)" v-bind:alt="pet.name" v-on:error="onPetImageError($event)" />
                    <span class="selected-pet-name">{{ pet.name }}</span>
                    <span v-if="upgraderSelected.length === 1" class="selected-pet-value">
                        <img src="@/assets/img/icons/coin.svg" alt="" />
                        {{ pet.valueLabel || upgraderFormatValue(pet.amountFixed) }}
                    </span>
                </button>
            </div>
            <div v-else class="items-image">
                <svg width="136" height="86" viewBox="0 0 136 86" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M47.3304 86L20.9692 83.5775L4.19383 74.493L0 60.5634L4.19383 49.662L12.5815 39.9718L16.7753 37.5493L23.3656 32.7042L29.3568 30.2817L32.9515 21.1972L35.9471 10.2958L44.3348 3.02817L47.3304 2.42254L61.7093 1.21127L79.6828 0L94.0617 1.21127L107.242 4.23944L110.238 6.66197L113.233 18.7746L120.423 21.1972L130.608 26.6479L136 35.7324L134.802 48.4507L127.013 58.7465L108.441 70.8592L78.4846 81.1549L47.3304 86Z" fill="url(#paint0_linear_4806_774)" fill-opacity="0.27"/>
                    <defs>
                        <linearGradient id="paint0_linear_4806_774" x1="68" y1="0" x2="68" y2="86" gradientUnits="userSpaceOnUse">
                            <stop/>
                            <stop offset="1" stop-opacity="0.28"/>
                        </linearGradient>
                    </defs>
                </svg>

            </div>
            <div class="items-info">{{ upgraderSelected.length }} / 10 PETS SELECTED</div>
        </div>
    </div>
</template>

<script>
    import { mapGetters, mapActions, mapMutations } from 'vuex';
    import IconUpgraderModeGradient from '@/components/icons/IconUpgraderModeGradient';
    import IconUpgraderGradient from '@/components/icons/IconUpgraderGradient';
    import { formatBetAmountInput, parseBetAmount, sanitizeBetAmountInput } from '@/utils/betAmount';
    import placeholder from '@/assets/img/anon.png';
    import ps99PetImage from '@/utils/ps99PetImage';

    const MIN_BET_GEMS = 10000000;
    const MAX_BET_GEMS = 200000000000;
    const MIN_BET_INTERNAL = MIN_BET_GEMS * 1000;
    const MAX_BET_INTERNAL = MAX_BET_GEMS * 1000;
    const MIN_WHEEL_SPIN_MS = 850;
    const WHEEL_SPIN_ACCELERATION_MS = 350;
    const WHEEL_SPIN_SPEED = 1080;
    const clampBetAmount = amount => Math.min(MAX_BET_INTERNAL, Math.max(MIN_BET_INTERNAL, Math.floor(amount)));

    export default {
        name: 'UpgraderGame',
        components: {
            IconUpgraderModeGradient,
            IconUpgraderGradient
        },
        data() {
            return {
                upgraderAmount: null,
                upgraderMode: 'under',
                upgraderArrowRotation: 0,
                upgraderIsSpinning: false,
                upgraderIsLanding: false,
                upgraderIsDestroyed: false,
                upgraderSpinFrame: null,
                upgraderSpinResolve: null
            }
        },
        methods: {
            ...mapActions([
                'notificationShow',
                'modalsSetShow',
                'upgraderToggleSelected',
                'upgraderSendBetSocket'
            ]),
            ...mapMutations([
                'auth_update_user'
            ]),
            upgraderFormatValue(value) {
                return this.$formatGemValue(value);
            },
            upgraderValidateInput() {
                this.upgraderAmount = sanitizeBetAmountInput(this.upgraderAmount);
            },
            upgraderFormatInput() {
                const amount = parseBetAmount(this.upgraderAmount);
                if(amount !== null) {
                    this.upgraderAmount = formatBetAmountInput(clampBetAmount(amount));
                } else if(String(this.upgraderAmount || '').trim() !== '') {
                    this.upgraderAmount = formatBetAmountInput(MIN_BET_INTERNAL);
                }
            },
            upgraderSetAmount(action) {
                let amount = parseBetAmount(this.upgraderAmount) || MIN_BET_INTERNAL;

                if(action === '1/2') {
                    amount = Math.floor(amount / 2);
                } else if(action === '2x') {
                    amount = Math.floor(amount * 2);
                } else if(action === 'max') {
                    const user = this.authUser.user;
                    if(!user) {
                        this.notificationShow({ type: 'error', message: 'Please sign in to use your balance.' });
                        return;
                    }

                    const balance = Number(user.balance);
                    if(!Number.isFinite(balance) || balance < MIN_BET_INTERNAL) {
                        this.notificationShow({ type: 'error', message: 'You need at least 10M gems to place a bet.' });
                        return;
                    }
                    amount = Math.min(balance, MAX_BET_INTERNAL);
                }

                this.upgraderAmount = formatBetAmountInput(clampBetAmount(amount));
            },
            upgraderFairButton() {
                if(this.authUser.user === null) {
                    this.notificationShow({ type: 'error', message: 'Please sign in to perform this action.' });
                    return;
                }

                this.modalsSetShow('FairSeed')
            },
            upgraderToggleButton() {
                this.upgraderMode = this.upgraderMode === 'under' ? 'over' : 'under';
            },
            async upgraderSendBet() {
                const user = this.authUser && this.authUser.user;
                if(!user) {
                    this.notificationShow({ type: 'error', message: 'Please sign in to perform this action.' });
                    return;
                }

                if(this.upgraderAmountInternal === null) {
                    this.notificationShow({ type: 'error', message: 'Enter a bet between 10M and 200B gems.' });
                    return;
                }

                if(this.upgraderSelected.length === 0) {
                    this.notificationShow({ type: 'error', message: 'Select at least one pet to upgrade.' });
                    return;
                }

                if(this.upgraderMultiplier <= 100) {
                    this.notificationShow({ type: 'error', message: 'The selected pets must be worth at least 1.01x your bet.' });
                    return;
                }

                if(Number(user.balance) < this.upgraderAmountInternal) {
                    this.notificationShow({ type: 'error', message: 'You don’t have enough balance for this bet.' });
                    return;
                }

                if(!this.socketUpgrader || this.socketUpgrader.connected !== true) {
                    this.notificationShow({ type: 'error', message: 'The upgrader is connecting. Please try again in a moment.' });
                    return;
                }

                const spinStartedAt = Date.now();
                this.upgraderStartWheelSpin();

                let response = null;
                try {
                    response = await this.upgraderSendBetSocket({
                        amount: this.upgraderAmountInternal,
                        petIds: this.upgraderSelected.map((pet) => pet._id),
                        mode: this.upgraderMode
                    });
                } catch(err) {
                    this.notificationShow({ type: 'error', message: err.message || 'The upgrade could not be completed.' });
                }

                const remainingSpinTime = MIN_WHEEL_SPIN_MS - (Date.now() - spinStartedAt);
                if(remainingSpinTime > 0) {
                    await new Promise((resolve) => setTimeout(resolve, remainingSpinTime));
                }

                await this.upgraderFinishWheelSpin(response && response.success === true ? response.game : null);
                const currentUser = this.authUser && this.authUser.user;
                if(
                    response &&
                    response.success === true &&
                    response.user &&
                    currentUser &&
                    currentUser._id === response.user._id
                ) {
                    this.auth_update_user(response.user);
                }
            },
            upgraderStartWheelSpin() {
                if(this.upgraderSpinFrame !== null) {
                    cancelAnimationFrame(this.upgraderSpinFrame);
                }

                this.upgraderIsLanding = false;
                this.upgraderIsSpinning = true;

                const startingRotation = this.upgraderArrowRotation;
                const startedAt = performance.now();
                const spin = (timestamp) => {
                    if(this.upgraderIsSpinning !== true) { return; }
                    const elapsed = Math.max(0, timestamp - startedAt);
                    const accelerationProgress = Math.min(1, elapsed / WHEEL_SPIN_ACCELERATION_MS);
                    const accelerationSeconds = WHEEL_SPIN_ACCELERATION_MS / 1000;
                    const accelerationRotation = WHEEL_SPIN_SPEED * accelerationSeconds * (
                        Math.pow(accelerationProgress, 3) - (0.5 * Math.pow(accelerationProgress, 4))
                    );
                    const cruisingRotation = elapsed > WHEEL_SPIN_ACCELERATION_MS
                        ? WHEEL_SPIN_SPEED * ((elapsed - WHEEL_SPIN_ACCELERATION_MS) / 1000)
                        : 0;
                    this.upgraderArrowRotation = startingRotation + accelerationRotation + cruisingRotation;
                    this.upgraderSpinFrame = requestAnimationFrame(spin);
                };

                this.upgraderSpinFrame = requestAnimationFrame(spin);
            },
            upgraderFinishWheelSpin(game) {
                if(this.upgraderIsDestroyed === true) { return Promise.resolve(); }
                if(this.upgraderSpinFrame !== null) {
                    cancelAnimationFrame(this.upgraderSpinFrame);
                    this.upgraderSpinFrame = null;
                }

                this.upgraderIsSpinning = false;
                this.upgraderIsLanding = true;

                const startingRotation = this.upgraderArrowRotation;
                let landingRotation = 360;
                const outcome = Number(game && game.outcome);
                if(Number.isInteger(outcome) && outcome >= 0 && outcome < 100000) {
                    const targetRotation = (outcome / 100000) * 360;
                    const currentRotation = ((startingRotation % 360) + 360) % 360;
                    const alignmentRotation = (targetRotation - currentRotation + 360) % 360;
                    landingRotation = alignmentRotation + 360;
                }

                const landingDuration = (3 * landingRotation / WHEEL_SPIN_SPEED) * 1000;
                const startedAt = performance.now();
                return new Promise((resolve) => {
                    this.upgraderSpinResolve = resolve;
                    const completeLanding = () => {
                        this.upgraderIsLanding = false;
                        this.upgraderSpinFrame = null;
                        const resolveSpin = this.upgraderSpinResolve;
                        this.upgraderSpinResolve = null;
                        if(resolveSpin) { resolveSpin(); }
                    };
                    const land = (timestamp) => {
                        if(this.upgraderIsDestroyed === true || this.upgraderIsLanding !== true) {
                            completeLanding();
                            return;
                        }

                        const progress = Math.min(1, (timestamp - startedAt) / landingDuration);
                        const easedProgress = 1 - Math.pow(1 - progress, 3);
                        this.upgraderArrowRotation = startingRotation + landingRotation * easedProgress;

                        if(progress < 1) {
                            this.upgraderSpinFrame = requestAnimationFrame(land);
                        } else {
                            this.upgraderArrowRotation = ((startingRotation + landingRotation) % 360 + 360) % 360;
                            completeLanding();
                        }
                    };

                    this.upgraderSpinFrame = requestAnimationFrame(land);
                });
            },
            localPetImage(src) {
                return ps99PetImage(src) || placeholder;
            },
            onPetImageError(event) {
                if(event.target.dataset.fallback !== 'true') {
                    event.target.dataset.fallback = 'true';
                    event.target.src = placeholder;
                }
            }
        },
        beforeDestroy() {
            this.upgraderIsDestroyed = true;
            this.upgraderIsSpinning = false;
            this.upgraderIsLanding = false;
            if(this.upgraderSpinFrame !== null) {
                cancelAnimationFrame(this.upgraderSpinFrame);
                this.upgraderSpinFrame = null;
            }
            if(this.upgraderSpinResolve) {
                const resolveSpin = this.upgraderSpinResolve;
                this.upgraderSpinResolve = null;
                resolveSpin();
            }
        },
        computed: {
            ...mapGetters([
                'socketSendLoading',
                'authUser',
                'upgraderSelected',
                'upgraderGame',
                'socketUpgrader'
            ]),
            upgraderArrowStyle() {
                return { transform: `rotate(${this.upgraderArrowRotation}deg)` };
            },
            upgraderChanceArcTransform() {
                const arcStart = this.upgraderMode === 'under' ? 0 : 100 - this.upgraderChance;
                return `rotate(${(-90 + arcStart * 3.6)} 16.365 16.365)`;
            },
            upgraderAmountInternal() {
                const amount = parseBetAmount(this.upgraderAmount);
                return amount !== null && amount >= MIN_BET_INTERNAL && amount <= MAX_BET_INTERNAL ? amount : null;
            },
            upgraderTargetAmount() {
                if(this.upgraderSelected.length === 0) {
                    return null;
                }

                let amount = 0;
                for(const pet of this.upgraderSelected) {
                    const petAmount = Math.floor(Number(pet.amountFixed) * 1000);
                    if(!Number.isSafeInteger(petAmount) || petAmount <= 0) {
                        return null;
                    }

                    amount += petAmount;
                    if(!Number.isSafeInteger(amount)) {
                        return null;
                    }
                }
                return amount;
            },
            upgraderMultiplier() {
                if(this.upgraderAmountInternal === null || this.upgraderTargetAmount === null) {
                    return 0;
                }
                return Math.floor(this.upgraderTargetAmount / this.upgraderAmountInternal * 100);
            },
            upgraderChanceTickets() {
                return this.upgraderMultiplier > 100 ? Math.floor(9000 / this.upgraderMultiplier * 1000) : 0;
            },
            upgraderChance() {
                return this.upgraderChanceTickets / 1000;
            },
            upgraderChanceMessage() {
                if(this.upgraderSelected.length === 0) {
                    return 'SELECT PETS TO CALCULATE YOUR CHANCE';
                }
                if(this.upgraderAmountInternal === null) {
                    return 'ENTER A VALID BET AMOUNT';
                }
                if(this.upgraderTargetAmount === null) {
                    return 'SELECT PETS WITH A VALID TOTAL VALUE';
                }
                if(this.upgraderMultiplier <= 100) {
                    return 'TARGET VALUE MUST BE AT LEAST 1.01X YOUR BET';
                }

                const start = this.upgraderMode === 'under' ? 0 : 100000 - this.upgraderChanceTickets;
                const end = this.upgraderMode === 'under' ? this.upgraderChanceTickets : 100000;
                return `${(start / 100000).toFixed(5)} - ${(end / 100000).toFixed(5)}`;
            },
            upgraderCanBet() {
                const user = this.authUser && this.authUser.user;
                return Boolean(
                    user &&
                    this.socketUpgrader &&
                    this.socketUpgrader.connected === true &&
                    this.socketSendLoading === null &&
                    this.upgraderIsSpinning !== true &&
                    this.upgraderIsLanding !== true &&
                    this.upgraderAmountInternal !== null &&
                    this.upgraderMultiplier > 100 &&
                    this.upgraderChanceTickets > 0 &&
                    Number(user.balance) >= this.upgraderAmountInternal
                );
            },
            upgraderSliderAmount: {
                get() {
                    const amount = parseBetAmount(this.upgraderAmount);
                    if(amount === null) {
                        return MIN_BET_GEMS;
                    }
                    return Math.min(MAX_BET_GEMS, Math.max(MIN_BET_GEMS, amount / 1000));
                },
                set(value) {
                    const amount = Number(value);
                    if(Number.isFinite(amount)) {
                        this.upgraderAmount = formatBetAmountInput(clampBetAmount(amount * 1000));
                    }
                }
            },
            upgraderGetPercentageAmount() {
                return ((this.upgraderSliderAmount - MIN_BET_GEMS) / (MAX_BET_GEMS - MIN_BET_GEMS)) * 100;
            }
        }
    }
</script>

<style scoped>
    .upgrader-game {
        width: 1200px;
        display: flex;
    }

    .upgrader-game .game-controls,
    .upgrader-game .game-items {
        width: 360px;
        height: 360px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        padding: 35px 25px 20px 25px;
        border-radius: 15px;
        background: rgba(12, 63, 103, 0.2);
        border: 1px dashed rgba(62, 109, 146, 0.35);
    }

    .upgrader-game .controls-title,
    .upgrader-game .items-title {
        text-align: center;
        font-size: 13px;
        font-weight: 700;
        color: #5e768e;
    }

    .upgrader-game .items-title {
        width: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
    }

    .upgrader-game .items-count {
        padding: 5px 8px;
        border: 1px solid rgba(0, 255, 194, 0.18);
        border-radius: 6px;
        color: #00ffc2;
        background: rgba(0, 255, 194, 0.06);
        font-size: 10px;
        letter-spacing: 0.3px;
        white-space: nowrap;
    }

    .upgrader-game .items-selected {
        width: 100%;
        max-height: 235px;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        align-content: start;
        gap: 5px;
        padding: 3px;
        overflow-y: auto;
    }

    .upgrader-game .selected-pet {
        position: relative;
        min-width: 0;
        height: 40px;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px 4px 5px;
        border: 1px solid rgba(62, 109, 146, 0.45);
        border-radius: 9px;
        color: #d7e8f4;
        text-align: left;
        background: linear-gradient(145deg, rgba(10, 48, 73, 0.9), rgba(3, 26, 45, 0.95));
        cursor: pointer;
        transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
    }

    .upgrader-game .selected-pet:focus-visible {
        outline: 2px solid #00ffc2;
        outline-offset: 2px;
    }

    .upgrader-game .selected-pet:hover,
    .upgrader-game .selected-pet:focus-visible {
        border-color: rgba(0, 255, 194, 0.75);
        background: linear-gradient(145deg, rgba(10, 72, 81, 0.8), rgba(3, 36, 52, 0.98));
        transform: translateY(-1px);
    }

    .upgrader-game .selected-pet > img {
        width: 32px;
        height: 32px;
        flex: 0 0 32px;
        padding: 3px;
        border-radius: 7px;
        object-fit: contain;
        background: radial-gradient(circle, rgba(28, 99, 130, 0.5), rgba(3, 26, 45, 0.4));
    }

    .upgrader-game .selected-pet-name {
        display: -webkit-box;
        overflow: hidden;
        color: #dcecf6;
        font-size: 10px;
        font-weight: 700;
        line-height: 1.25;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
    }

    .upgrader-game .selected-pet-remove {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 22px;
        height: 22px;
        display: flex;
        justify-content: center;
        align-items: center;
        border: 1px solid rgba(126, 157, 181, 0.18);
        border-radius: 50%;
        color: #91aabd;
        background: rgba(3, 26, 45, 0.7);
        font-size: 15px;
        line-height: 1;
        transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease;
    }

    .upgrader-game .selected-pet:hover .selected-pet-remove,
    .upgrader-game .selected-pet:focus-visible .selected-pet-remove {
        border-color: rgba(255, 117, 137, 0.35);
        color: #ff9aab;
        background: rgba(82, 29, 49, 0.7);
    }

    .upgrader-game .items-selected-single {
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .upgrader-game .items-selected-single .selected-pet {
        width: min(220px, 100%);
        height: 190px;
        flex-direction: column;
        justify-content: center;
        gap: 8px;
        padding: 20px 14px 12px;
        border-color: rgba(0, 255, 194, 0.32);
        border-radius: 14px;
        background:
            radial-gradient(circle at 50% 20%, rgba(0, 255, 194, 0.13), transparent 58%),
            linear-gradient(155deg, rgba(5, 40, 59, 0.98), rgba(3, 24, 42, 0.98));
        box-shadow: inset 0 1px 0 rgba(207, 255, 247, 0.06), 0 12px 28px rgba(0, 0, 0, 0.16);
    }

    .upgrader-game .items-selected-single .selected-pet > img {
        width: 76px;
        height: 76px;
        flex: 0 0 76px;
        padding: 6px;
        border: 1px solid rgba(153, 241, 229, 0.2);
        border-radius: 13px;
        background: radial-gradient(circle, rgba(25, 99, 119, 0.55), rgba(3, 26, 45, 0.72));
        filter: drop-shadow(0 5px 12px rgba(0, 255, 194, 0.12));
    }

    .upgrader-game .items-selected-single .selected-pet-name {
        max-width: 100%;
        text-align: center;
        font-size: 12px;
        line-height: 1.35;
        -webkit-line-clamp: 2;
    }

    .upgrader-game .selected-pet-value {
        display: none;
    }

    .upgrader-game .items-selected-single .selected-pet-value {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border: 1px solid rgba(0, 255, 194, 0.12);
        border-radius: 20px;
        color: #81f3d9;
        background: rgba(0, 255, 194, 0.06);
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.15px;
    }

    .upgrader-game .items-selected-single .selected-pet-value img {
        width: 13px;
        height: 13px;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        filter: none;
    }

    .upgrader-game .items-info {
        padding: 6px 11px;
        border-radius: 20px;
        color: #7e9db5;
        background: rgba(4, 25, 41, 0.55);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.4px;
    }

    .upgrader-game .controls-amount {
        width: 100%;
    }

    .upgrader-game .amount-input {
        width: 100%;
        height: 50px;
        position: relative;
        padding: 1px;
    }

    .upgrader-game .amount-input::before {
        content: '';
        width: 100%;
        height: 50px;
        position: absolute;
        top: 0;
        left: 0;
        background: linear-gradient(180deg, #04131f 0%, #223a4e 100%);
        clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 25%, 100% 75%, calc(100% - 10px) 100%, 10px 100%, 0 75%, 0 25%);
    }

    .upgrader-game .amount-input input {
        width: 100%;
        height: 100%;
        padding: 0 100px 0 43px;
        font-size: 12px;
        font-weight: 600;
        color: #ffffff;
        background-color: #031a2d;
        clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 25%, 100% 75%, calc(100% - 10px) 100%, 10px 100%, 0 75%, 0 25%);
    }

    .upgrader-game .amount-input input::placeholder {
        color: #5e768e;
    }

    .upgrader-game .amount-input img {
        width: 19px;
        height: 19px;
        position: absolute;
        top: 50%;
        left: 15px;
        transform: translate(0, -50%);
    }

    .upgrader-game .controls-amount input[type='range'] {
        width: 100%;
        height: 10px;
        margin-top: 16px;
        border-radius: 5px;
        outline: none;
        -webkit-appearance: none;
        -moz-apperance: none;
        background: rgba(0, 0, 0, 0.35);
        transition: all 0.03s ease;
    }

    .upgrader-game .amount-limits {
        display: flex;
        justify-content: space-between;
        margin-top: 7px;
        color: #5e768e;
        font-size: 10px;
        font-weight: 700;
    }

    .upgrader-game .controls-amount input[type='range']::-webkit-slider-thumb {
        width: 16px;
        height: 16px;
        border-radius: 100%;
        background-color: #ffffff;
        -webkit-appearance: none;
        appearance: none;
        cursor: pointer;
    }

    .upgrader-game .controls-amount input[type='range']::-moz-range-thumb {
        width: 16px;
        height: 16px;
        border-radius: 100%;
        background-color: #ffffff;
        cursor: pointer;
    }

    .upgrader-game .input-buttons {
        position: absolute;
        top: 50%;
        right: 15px;
        transform: translate(0, -50%);
    }

    .upgrader-game .input-buttons button {
        width: 36px;
        height: 27px;
        margin-right: 5px;
    }

    .upgrader-game .input-buttons button:last-of-type {
        margin-right: 0;
    }

    .upgrader-game .input-buttons button .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        font-size: 11px;
        font-weight: 800;
        color: #ffffff;
        background: linear-gradient(255deg, #00ffc2 0%, #00aa6d 100%);
        clip-path: polygon(4px 0, calc(100% - 4px) 0, 100% 25%, 100% 75%, calc(100% - 4px) 100%, 4px 100%, 0 75%, 0 25%);
    }

    .upgrader-game button.button-fair {
        width: 112px;
        height: 32px;
    }

    .upgrader-game button.button-fair .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        font-size: 12px;
        font-weight: 700;
        color: #bbbfd0;
        background: #214059;
        transition: color 0.3s ease;
        clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 25%, 100% 75%, calc(100% - 6px) 100%, 6px 100%, 0 75%, 0 25%);
    }

    .upgrader-game button.button-fair:hover .button-inner {
        color: #ffffff;
    }

    .upgrader-game button.button-fair .button-inner svg {
        margin-right: 6px;
        fill: #bbbfd0;
        transition: fill 0.3s ease;
    }

    .upgrader-game button.button-fair:hover .button-inner svg {
        fill: #ffffff;
    }

    .upgrader-game .game-mid {
        width: calc(100% - 720px);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
    }

    .upgrader-game .mid-spinner {
        width: 265px;
        height: 265px;
        position: relative;
        border-radius: 50%;
        padding: 1px;
        background: rgba(0, 0, 0, 0.25);
        border: 1px dashed rgba(62, 109, 146, 0.35);
    }

    .upgrader-game .spinner-graph {
        width: 270px;
        height: 270px;
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        display: flex;
        justify-content: center;
        align-items: center;
    }

    .upgrader-game .spinner-graph svg {
        fill: none;
        stroke-width: 0.3;
        stroke: transparent;
    }

    .upgrader-game .spinner-graph .spinner-track {
        stroke: rgba(91, 126, 151, 0.25);
        stroke-dasharray: 100 0;
    }

    .upgrader-game .spinner-graph .spinner-chance {
        stroke: #00ffc2;
        stroke-linecap: round;
        filter: drop-shadow(0 0 3px rgba(0, 255, 194, 0.72));
    }

    .upgrader-game .wheel-pointer-orbit {
        width: 100%;
        height: 100%;
        position: absolute;
        inset: 0;
        z-index: 4;
        pointer-events: none;
    }

    .upgrader-game .wheel-pointer {
        width: 0;
        height: 0;
        position: absolute;
        top: -6px;
        left: 50%;
        z-index: 4;
        border-top: 15px solid #e8fffb;
        border-right: 9px solid transparent;
        border-left: 9px solid transparent;
        filter: drop-shadow(0 0 5px rgba(0, 255, 194, 0.9));
        transform: translateX(-50%);
    }

    .upgrader-game .spinner-inner {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        position: relative;
        z-index: 2;
        font-size: 18px;
        font-weight: 700;
        color: #bbbfd0;
    }

    .upgrader-game .inner-chance {
        font-size: 24px;
        font-weight: 700;
        color: #ffffff;
    }

    .upgrader-game .inner-chance span {
        color: #00ffc2;
    }

    .upgrader-game .inner-tickets {
        font-size: 12px;
        font-weight: 600;
        color: rgba(187, 191, 208, 0.5);
        text-align: center;
    }

    .upgrader-game .inner-result {
        margin-top: 4px;
        color: #00ffc2;
        font-size: 10px;
        font-weight: 700;
        text-align: center;
    }

    .upgrader-game button.button-toggle {
        display: flex;
        align-items: center;
        margin-top: 19px;
        font-size: 12px;
        font-weight: 800;
        color: #ffffff;
    }

    .upgrader-game button.button-toggle span {
        margin-right: 4px;
        color: #00ffc2;
    }

    .upgrader-game button.button-toggle svg {
        margin-right: 5px;
    }

    .upgrader-game button.button-toggle.button-under svg {
        transform: rotate(180deg);
    }

    .upgrader-game button.button-upgrade {
        width: 230px;
        height: 48px;
        position: relative;
        margin-top: 14px;
        padding: 1px;
    }

    .upgrader-game button.button-upgrade:disabled {
        opacity: 0.45;
        cursor: not-allowed;
    }

    .upgrader-game button.button-upgrade:before {
        content: '';
        width: 100%;
        height: 100%;
        position: absolute;
        top: 0;
        left: 0;
        background: #325baa;
        clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 25%, 100% 75%, calc(100% - 8px) 100%, 8px 100%, 0 75%, 0 25%);
    }

    .upgrader-game button.button-upgrade .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        background: linear-gradient(90deg, rgba(97, 138, 241, 0.1) 0%, rgba(28, 99, 182, 0.1) 100%),
                    linear-gradient(90deg, rgba(0, 0, 0, 0.1) 0%, rgba(0, 0, 0, 0.1) 100%), #05233a;
        clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 25%, 100% 75%, calc(100% - 8px) 100%, 8px 100%, 0 75%, 0 25%);
    }

    .upgrader-game button.button-upgrade .button-inner svg:nth-child(1) {
        width: 52px;
        height: 38px;
        position: absolute;
        top: 50%;
        left: 35px;
        transform: translate(0, -50%);
        opacity: 0.08;
        z-index: -1;
    }

    .upgrader-game button.button-upgrade .button-inner svg:nth-child(2) {
        margin-right: 6px;
    }

    .upgrader-game button.button-upgrade .button-inner span {
        font-size: 14px;
        font-weight: 800;
        background: linear-gradient(90deg, #618AF1 0%, #1C63B6 100%);
        background-clip: text;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
    }
</style>