<template>
    <div class="login-roblox">
        <div class="roblox-heading">
            <h2>Verify your Roblox account</h2>
            <p>Link your account with a one-time phrase. PetStake never asks for your Roblox password.</p>
        </div>

        <ol class="roblox-steps" aria-label="Roblox verification steps">
            <li
                v-for="(label, index) in stepLabels"
                v-bind:key="label"
                v-bind:class="{ 'is-current': step === index + 1, 'is-complete': step > index + 1 }"
                v-bind:aria-current="step === index + 1 ? 'step' : null"
            >
                <span class="step-number">{{ index + 1 }}</span>
                <span>{{ label }}</span>
            </li>
        </ol>

        <section v-if="step === 1" class="roblox-panel">
            <label class="element-title" for="roblox-username">Roblox username</label>
            <input
                id="roblox-username"
                v-model="loginUsername"
                class="roblox-input"
                type="text"
                autocomplete="username"
                autocapitalize="none"
                placeholder="Enter your Roblox username"
                v-on:keyup.enter="startVerification"
            />
            <p class="roblox-info">Use your username, not your display name.</p>
            <button
                type="button"
                class="button-action"
                v-bind:disabled="authSendLoginLoading || loginUsername.trim() === ''"
                v-on:click="startVerification"
            >
                <ButtonLoading v-if="authSendLoginLoading" />
                <span v-else>Find account</span>
            </button>
        </section>

        <section v-else-if="step === 2" class="roblox-panel">
            <h3>Is this the right account?</h3>
            <p class="roblox-info">Check the profile before we create your one-time phrase.</p>
            <div class="roblox-account">
                <img v-if="userAvatar" v-bind:src="userAvatar" alt="" class="account-avatar" />
                <div class="account-avatar account-avatar-placeholder" v-else aria-hidden="true">@</div>
                <div class="account-details">
                    <strong>{{ displayName }}</strong>
                    <span>@{{ verifiedUsername }}</span>
                </div>
            </div>
            <div class="roblox-buttons">
                <button
                    type="button"
                    class="button-action"
                    v-bind:disabled="authSendLoginLoading"
                    v-on:click="confirmAccount"
                >
                    <ButtonLoading v-if="authSendLoginLoading" />
                    <span v-else>Yes, this is me</span>
                </button>
                <button type="button" class="button-secondary" v-on:click="useDifferentAccount">
                    No, use a different username
                </button>
            </div>
        </section>

        <section v-else class="roblox-panel">
            <div class="roblox-account compact-account">
                <img v-if="userAvatar" v-bind:src="userAvatar" alt="" class="account-avatar" />
                <div class="account-avatar account-avatar-placeholder" v-else aria-hidden="true">@</div>
                <div class="account-details">
                    <strong>{{ displayName }}</strong>
                    <span>@{{ verifiedUsername }}</span>
                </div>
            </div>

            <h3>Add this phrase to your Roblox About section</h3>
            <p class="roblox-info">Save it to your profile's About section. We check the public profile automatically every 30 seconds.</p>

            <div class="phrase-card">
                <span class="phrase-label">PETSTAKE VERIFICATION PHRASE</span>
                <div class="phrase-row">
                    <code>{{ verificationCode }}</code>
                    <button type="button" class="copy-button" v-on:click="copyVerificationCode">
                        Copy
                    </button>
                </div>
            </div>

            <a
                v-if="robloxProfileUrl"
                class="profile-link"
                v-bind:href="robloxProfileUrl"
                target="_blank"
                rel="noopener noreferrer"
            >
                Open my Roblox profile
            </a>

            <div class="check-status" role="status" aria-live="polite">
                <span class="status-spinner" v-bind:class="{ 'is-active': isChecking }" aria-hidden="true"></span>
                <div>
                    <strong>{{ isChecking ? 'Checking your Roblox profile...' : 'Waiting for your phrase...' }}</strong>
                    <span>{{ verificationStatus }}</span>
                </div>
            </div>

            <button type="button" class="button-secondary" v-on:click="useDifferentAccount">
                {{ verificationExpired ? 'Start again' : 'Use a different Roblox account' }}
            </button>
        </section>
    </div>
</template>

<script>
    import { mapGetters, mapActions } from 'vuex';
    import ButtonLoading from '@/components/ButtonLoading';

    export default {
        name: 'LoginRoblox',
        components: {
            ButtonLoading
        },
        data() {
            return {
                stepLabels: ['Find account', 'Confirm', 'Add phrase'],
                loginUsername: '',
                verifiedUsername: '',
                displayName: '',
                userAvatar: null,
                robloxId: null,
                verificationCode: null,
                step: 1,
                pollTimer: null,
                checkInProgress: false,
                isChecking: false,
                verificationExpired: false,
                verificationStatus: 'We will keep checking automatically.'
            }
        },
        computed: {
            ...mapGetters([
                'authSendLoginLoading'
            ]),
            robloxProfileUrl() {
                return this.robloxId ? `https://www.roblox.com/users/${encodeURIComponent(this.robloxId)}/profile` : null;
            }
        },
        beforeDestroy() {
            this.stopPolling();
        },
        methods: {
            ...mapActions([
                'notificationShow',
                'authSendRobloxVerifyStart',
                'authSendRobloxVerifyCode',
                'authSendRobloxVerifyBio'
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
                    this.verificationCode = result.code;
                    this.verificationExpired = false;
                    this.step = 2;
                }
            },
            async confirmAccount() {
                if(!this.robloxId || this.authSendLoginLoading) {
                    return;
                }

                const result = await this.authSendRobloxVerifyCode({
                    username: this.verifiedUsername,
                    robloxId: this.robloxId
                });
                if(!result || result.success !== true || !result.code) {
                    return;
                }

                this.verificationCode = result.code;
                this.verificationExpired = false;
                this.step = 3;
                this.verificationStatus = 'We will check the public profile every 30 seconds.';
                this.pollTimer = setInterval(() => {
                    this.verifyBio();
                }, 30000);
                this.verifyBio();
            },
            async verifyBio() {
                if(!this.verificationCode || this.checkInProgress) {
                    return;
                }

                this.checkInProgress = true;
                this.isChecking = true;
                try {
                    const result = await this.authSendRobloxVerifyBio({
                        username: this.verifiedUsername,
                        code: this.verificationCode
                    });
                    if(result && result.success === true) {
                        this.stopPolling();
                    } else if(result && result.expired === true) {
                        this.verificationExpired = true;
                        this.verificationStatus = result.message;
                        this.stopPolling();
                    } else if(result && result.pending === true) {
                        this.verificationStatus = 'Not visible yet. Make sure the About text is saved and publicly visible.';
                    } else if(result === undefined) {
                        this.verificationStatus = 'Could not check right now. We will try again in 30 seconds.';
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
                this.verificationCode = null;
                this.verificationExpired = false;
                this.verificationStatus = 'We will keep checking automatically.';
                this.step = 1;
            },
            stopPolling() {
                if(this.pollTimer !== null) {
                    clearInterval(this.pollTimer);
                    this.pollTimer = null;
                }
            },
            async copyVerificationCode() {
                if(!this.verificationCode) {
                    return;
                }

                try {
                    if(typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                        await navigator.clipboard.writeText(this.verificationCode);
                    } else {
                        const element = document.createElement('textarea');
                        element.value = this.verificationCode;
                        element.setAttribute('readonly', '');
                        element.style.position = 'fixed';
                        element.style.opacity = '0';
                        document.body.appendChild(element);
                        let copied = false;
                        try {
                            element.select();
                            copied = document.execCommand('copy');
                        } finally {
                            document.body.removeChild(element);
                        }

                        if(!copied) {
                            throw new Error('Clipboard copy was unsuccessful.');
                        }
                    }

                    this.notificationShow({ type: 'success', message: 'Verification phrase copied.' });
                } catch(error) {
                    this.notificationShow({ type: 'error', message: 'Unable to copy the verification phrase.' });
                }
            }
        }
    }
</script>

<style scoped>
    .login-roblox {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 20px;
        color: #ffffff;
    }

    .roblox-heading {
        text-align: center;
    }

    .roblox-heading h2 {
        margin: 0;
        font-size: 23px;
        font-weight: 900;
    }

    .roblox-heading p,
    .roblox-info {
        margin: 8px 0 0;
        color: #8ba2b2;
        font-size: 14px;
        line-height: 1.5;
    }

    .roblox-steps {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        margin: 0;
        padding: 0 0 16px;
        list-style: none;
        border-bottom: 1px solid rgba(139, 162, 178, 0.18);
    }

    .roblox-steps li {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        color: #8ba2b2;
        font-size: 12px;
        font-weight: 700;
    }

    .step-number {
        width: 30px;
        height: 30px;
        display: grid;
        place-items: center;
        border-radius: 50%;
        background: #24324b;
        color: #a7b3c4;
    }

    .roblox-steps li.is-current,
    .roblox-steps li.is-complete {
        color: #00d9ce;
    }

    .roblox-steps li.is-current .step-number,
    .roblox-steps li.is-complete .step-number {
        background: #00cbd2;
        color: #062335;
    }

    .roblox-panel {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    .roblox-panel h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
    }

    .element-title {
        color: #a7b3c4;
        font-size: 12px;
        font-weight: 800;
        text-transform: uppercase;
    }

    .roblox-input {
        width: 100%;
        height: 52px;
        box-sizing: border-box;
        padding: 0 16px;
        border: 1px solid #31527a;
        border-radius: 13px;
        outline: none;
        background: #263650;
        color: #ffffff;
        font: inherit;
    }

    .roblox-input:focus {
        border-color: #00cbd2;
        box-shadow: 0 0 0 2px rgba(0, 203, 210, 0.15);
    }

    .roblox-account {
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 13px;
        padding: 13px;
        border: 1px solid rgba(139, 162, 178, 0.18);
        border-radius: 15px;
        background: rgba(31, 43, 66, 0.8);
    }

    .account-avatar {
        width: 50px;
        height: 50px;
        flex: 0 0 50px;
        border-radius: 50%;
        object-fit: cover;
        background: #15253b;
    }

    .account-avatar-placeholder {
        display: grid;
        place-items: center;
        color: #00d9ce;
        font-weight: 900;
    }

    .account-details {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
        overflow-wrap: anywhere;
    }

    .account-details span {
        color: #a7b3c4;
        font-size: 13px;
    }

    .compact-account {
        padding: 0;
        border: 0;
        background: transparent;
    }

    .phrase-card {
        padding: 15px;
        border: 1px solid rgba(0, 203, 210, 0.45);
        border-radius: 15px;
        background: rgba(0, 203, 210, 0.08);
    }

    .phrase-label {
        display: block;
        margin-bottom: 12px;
        color: #00d9ce;
        font-size: 11px;
        font-weight: 900;
        letter-spacing: 0.08em;
    }

    .phrase-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }

    .phrase-row code {
        min-width: 0;
        color: #ffffff;
        font-size: 15px;
        font-weight: 800;
        line-height: 1.5;
        overflow-wrap: anywhere;
    }

    .copy-button {
        flex: 0 0 auto;
        padding: 9px 12px;
        border: 1px solid rgba(139, 162, 178, 0.25);
        border-radius: 9px;
        background: #111b31;
        color: #ffffff;
        font-weight: 700;
        cursor: pointer;
    }

    .profile-link {
        display: block;
        padding: 13px;
        border: 1px solid rgba(139, 162, 178, 0.18);
        border-radius: 12px;
        color: #ffffff;
        text-align: center;
        text-decoration: none;
        font-weight: 700;
    }

    .profile-link:hover {
        border-color: #00cbd2;
    }

    .check-status {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 13px;
        border-radius: 13px;
        background: rgba(31, 43, 66, 0.8);
    }

    .check-status > div {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .check-status span:not(.status-spinner) {
        color: #a7b3c4;
        font-size: 12px;
        line-height: 1.4;
    }

    .status-spinner {
        width: 18px;
        height: 18px;
        flex: 0 0 18px;
        border: 2px solid rgba(0, 203, 210, 0.2);
        border-top-color: #00cbd2;
        border-radius: 50%;
    }

    .status-spinner.is-active {
        animation: spin 0.8s linear infinite;
    }

    .roblox-buttons {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .button-action,
    .button-secondary {
        width: 100%;
        min-height: 48px;
        padding: 12px 16px;
        border-radius: 12px;
        font: inherit;
        font-weight: 800;
        cursor: pointer;
    }

    .button-action {
        border: 0;
        background: #1760ed;
        color: #ffffff;
    }

    .button-action:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }

    .button-secondary {
        border: 1px solid rgba(139, 162, 178, 0.18);
        background: transparent;
        color: #a7b3c4;
    }

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }

    @media only screen and (max-width: 430px) {
        .roblox-heading h2 {
            font-size: 20px;
        }

        .phrase-row {
            align-items: flex-start;
            flex-direction: column;
        }

        .copy-button {
            align-self: flex-end;
        }
    }
</style>
