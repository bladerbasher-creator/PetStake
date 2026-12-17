<template>
    <div class="login-roblox">
        <div class="roblox-heading">
            <h2>Verify with Roblox Group</h2>
            <p>Request to join the group. Once the request is accepted, PetStake checks public membership and signs you in.</p>
        </div>

        <ol class="roblox-steps">
            <li v-for="(label, index) in stepLabels" v-bind:key="label" v-bind:class="{ 'is-current': step === index + 1, 'is-complete': step > index + 1 }">
                <span class="step-number">{{ index + 1 }}</span>
                <span>{{ label }}</span>
            </li>
        </ol>

        <section v-if="step === 1" class="roblox-panel">
            <label class="element-title" for="roblox-username">Roblox username</label>
            <input id="roblox-username" v-model="loginUsername" class="roblox-input" type="text" autocomplete="username" placeholder="Enter your Roblox username" v-on:keyup.enter="startVerification" />
            <p class="roblox-info">Use your username, not your display name.</p>
            <button type="button" class="button-action" v-bind:disabled="authSendLoginLoading || loginUsername.trim() === ''" v-on:click="startVerification">
                <ButtonLoading v-if="authSendLoginLoading" />
                <span v-else>Find account</span>
            </button>
        </section>

        <section v-else-if="step === 2" class="roblox-panel">
            <h3>Is this the right account?</h3>
            <div class="roblox-account">
                <img v-if="userAvatar" v-bind:src="userAvatar" alt="" class="account-avatar" />
                <div v-else class="account-avatar account-avatar-placeholder">@</div>
                <div class="account-details">
                    <strong>{{ displayName }}</strong>
                    <span>@{{ verifiedUsername }}</span>
                </div>
            </div>
            <div class="roblox-buttons">
                <button type="button" class="button-action" v-on:click="confirmAccount">Yes, continue</button>
                <button type="button" class="button-secondary" v-on:click="useDifferentAccount">No, use a different username</button>
            </div>
        </section>

        <section v-else class="roblox-panel">
            <div class="roblox-account compact-account">
                <img v-if="userAvatar" v-bind:src="userAvatar" alt="" class="account-avatar" />
                <div v-else class="account-avatar account-avatar-placeholder">@</div>
                <div class="account-details">
                    <strong>{{ displayName }}</strong>
                    <span>@{{ verifiedUsername }}</span>
                </div>
            </div>

            <h3>Request to join MIA | missing in action</h3>
            <p class="roblox-info">Submit a join request and wait for it to be accepted within {{ secondsRemaining }} seconds. PetStake will verify accepted group membership.</p>
            <a class="profile-link" v-bind:href="groupUrl" target="_blank" rel="noopener noreferrer">Open Roblox group</a>

            <div class="check-status" role="status" aria-live="polite">
                <span class="status-spinner" v-bind:class="{ 'is-active': isChecking }" aria-hidden="true"></span>
                <div>
                    <strong>{{ isChecking ? 'Checking group membership...' : 'Waiting for accepted membership...' }}</strong>
                    <span>{{ verificationStatus }}</span>
                </div>
            </div>

            <button type="button" class="button-secondary" v-on:click="useDifferentAccount">Use a different Roblox account</button>
        </section>
    </div>
</template>

<script>
    import { mapGetters, mapActions } from 'vuex';
    import ButtonLoading from '@/components/ButtonLoading';

    export default {
        name: 'LoginRoblox',
        components: { ButtonLoading },
        data() {
            return {
                stepLabels: ['Find account', 'Confirm', 'Join group'],
                loginUsername: '',
                verifiedUsername: '',
                displayName: '',
                userAvatar: null,
                robloxId: null,
                step: 1,
                pollTimer: null,
                countdownTimer: null,
                checkInProgress: false,
                isChecking: false,
                session: null,
                expiresAt: null,
                secondsRemaining: 180,
                verificationStatus: 'PetStake checks accepted group membership every 5 seconds.'
            }
        },
        computed: {
            ...mapGetters(['authSendLoginLoading']),
            groupUrl() {
                return 'https://www.roblox.com/groups/35483516/MIA-missing-in-action#!/about';
            }
        },
        beforeDestroy() {
            this.stopPolling();
        },
        methods: {
            ...mapActions([
                'notificationShow',
                'authSendRobloxVerifyStart',
                'authSendRobloxVerifyGroupStart',
                'authSendRobloxVerifyGroup'
            ]),
            async startVerification() {
                const username = this.loginUsername.trim();
                if(username === '' || this.authSendLoginLoading) {
                    return;
                }

                const result = await this.authSendRobloxVerifyStart({ username });
                if(result && result.success === true) {
                    this.verifiedUsername = result.username;
                    this.displayName = result.displayName || result.username;
                    this.userAvatar = result.avatar;
                    this.robloxId = result.robloxId;
                    this.step = 2;
                }
            },
            async confirmAccount() {
                if(this.authSendLoginLoading) {
                    return;
                }

                const result = await this.authSendRobloxVerifyGroupStart({
                    username: this.verifiedUsername,
                    robloxId: this.robloxId
                });
                if(!result || result.success !== true || !result.session) {
                    return;
                }

                this.session = result.session;
                this.expiresAt = result.expiresAt;
                this.secondsRemaining = 180;
                this.step = 3;
                this.countdownTimer = setInterval(() => this.updateCountdown(), 1000);
                this.pollTimer = setInterval(() => this.verifyGroup(), 5000);
                this.verifyGroup();
            },
            updateCountdown() {
                this.secondsRemaining = Math.max(0, Math.ceil((this.expiresAt - Date.now()) / 1000));
                if(this.secondsRemaining === 0) {
                    this.stopPolling();
                    this.verificationStatus = 'The 3-minute join window expired.';
                }
            },
            async verifyGroup() {
                if(this.checkInProgress) {
                    return;
                }

                this.checkInProgress = true;
                this.isChecking = true;
                try {
                    const result = await this.authSendRobloxVerifyGroup({
                        username: this.verifiedUsername,
                        robloxId: this.robloxId,
                        session: this.session
                    });
                    if(result && result.success === true) {
                        this.stopPolling();
                    } else if(result && result.expired === true) {
                        this.stopPolling();
                        this.verificationStatus = result.message;
                    } else if(result && result.pending === true) {
                        this.verificationStatus = 'No accepted membership yet. Join within the 3-minute window.';
                    } else if(result === undefined) {
                        this.verificationStatus = 'Could not check right now. We will try again in 5 seconds.';
                    }
                } finally {
                    this.checkInProgress = false;
                    this.isChecking = false;
                }
            },
            useDifferentAccount() {
                this.stopPolling();
                this.loginUsername = '';
                this.verifiedUsername = '';
                this.displayName = '';
                this.userAvatar = null;
                this.robloxId = null;
                this.session = null;
                this.expiresAt = null;
                this.verificationStatus = 'PetStake checks accepted group membership every 5 seconds.';
                this.step = 1;
            },
            stopPolling() {
                if(this.countdownTimer !== null) {
                    clearInterval(this.countdownTimer);
                    this.countdownTimer = null;
                }
                if(this.pollTimer !== null) {
                    clearInterval(this.pollTimer);
                    this.pollTimer = null;
                }
            }
        }
    }
</script>

<style scoped>
    .login-roblox { width: 100%; display: flex; flex-direction: column; gap: 20px; color: #fff; }
    .roblox-heading { text-align: center; }
    .roblox-heading h2 { margin: 0; font-size: 23px; }
    .roblox-heading p, .roblox-info { color: #8ba2b2; font-size: 14px; line-height: 1.5; }
    .roblox-steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0; padding: 0 0 16px; list-style: none; border-bottom: 1px solid rgba(139,162,178,.18); }
    .roblox-steps li { display: flex; flex-direction: column; align-items: center; gap: 8px; color: #8ba2b2; font-size: 12px; font-weight: 700; }
    .step-number { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 50%; background: #24324b; color: #a7b3c4; }
    .roblox-steps li.is-current, .roblox-steps li.is-complete { color: #00d9ce; }
    .roblox-steps li.is-current .step-number, .roblox-steps li.is-complete .step-number { background: #00cbd2; color: #062335; }
    .roblox-panel { width: 100%; display: flex; flex-direction: column; gap: 14px; }
    .roblox-panel h3 { margin: 0; font-size: 18px; }
    .element-title { color: #a7b3c4; font-size: 12px; font-weight: 800; text-transform: uppercase; }
    .roblox-input { width: 100%; height: 52px; box-sizing: border-box; padding: 0 16px; border: 1px solid #31527a; border-radius: 13px; outline: none; background: #263650; color: #fff; }
    .roblox-input:focus { border-color: #00cbd2; }
    .roblox-account { display: flex; align-items: center; gap: 13px; padding: 13px; border: 1px solid rgba(139,162,178,.18); border-radius: 15px; background: rgba(31,43,66,.8); }
    .account-avatar { width: 50px; height: 50px; flex: 0 0 50px; border-radius: 50%; object-fit: cover; background: #15253b; }
    .account-avatar-placeholder { display: grid; place-items: center; color: #00d9ce; font-weight: 900; }
    .account-details { display: flex; flex-direction: column; gap: 4px; }
    .account-details span { color: #a7b3c4; font-size: 13px; }
    .compact-account { padding: 0; border: 0; background: transparent; }
    .profile-link { display: block; padding: 13px; border: 1px solid rgba(139,162,178,.18); border-radius: 12px; color: #fff; text-align: center; text-decoration: none; font-weight: 700; }
    .check-status { display: flex; align-items: center; gap: 12px; padding: 13px; border-radius: 13px; background: rgba(31,43,66,.8); }
    .check-status > div { display: flex; flex-direction: column; gap: 4px; }
    .check-status span { color: #a7b3c4; font-size: 12px; }
    .status-spinner { width: 18px; height: 18px; flex: 0 0 18px; border: 2px solid rgba(0,203,210,.2); border-top-color: #00cbd2; border-radius: 50%; }
    .status-spinner.is-active { animation: spin .8s linear infinite; }
    .roblox-buttons { display: flex; flex-direction: column; gap: 10px; }
    .button-action, .button-secondary { width: 100%; min-height: 48px; padding: 12px 16px; border-radius: 12px; font: inherit; font-weight: 800; cursor: pointer; }
    .button-action { border: 0; background: #1760ed; color: #fff; }
    .button-secondary { border: 1px solid rgba(139,162,178,.18); background: transparent; color: #a7b3c4; }
    @keyframes spin { to { transform: rotate(360deg); } }
</style>
