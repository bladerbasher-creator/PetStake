<template>
    <div class="login-roblox">
        <div class="roblox-login">
            <div class="roblox-info">
                Continue to Roblox to approve your sign-in. This site never receives your Roblox password.
            </div>
            <div class="roblox-buttons">
                <button v-on:click="startRobloxOAuth" class="button-action" v-bind:disabled="oauthWindow !== null">
                    <div class="button-inner">
                        <div class="inner-content">{{ oauthWindow === null ? 'CONTINUE WITH ROBLOX' : 'WAITING FOR ROBLOX...' }}</div>
                    </div>
                </button>
            </div>
        </div>
    </div>
</template>

<script>
    import { mapActions } from 'vuex';

    export default {
        name: 'LoginRoblox',
        data() {
            return {
                oauthWindow: null,
                oauthWindowCheck: null,
                oauthMessageHandler: null
            }
        },
        methods: {
            ...mapActions([
                'notificationShow',
                'authAcceptRobloxOAuth'
            ]),
            startRobloxOAuth() {
                if(this.oauthWindow !== null) {
                    if(this.oauthWindow.closed !== true) {
                        this.oauthWindow.focus();
                        return;
                    }
                    this.cleanupRobloxOAuthWindow();
                }

                const backendUrl = process.env.VUE_APP_BACKEND_URL || window.location.origin;
                let oauthUrl;
                let backendOrigin;
                try {
                    oauthUrl = new URL('/auth/roblox/oauth', backendUrl).toString();
                    backendOrigin = new URL(backendUrl).origin;
                } catch {
                    this.notificationShow({ type: 'error', message: 'Roblox sign-in is unavailable. Please try again later.' });
                    return;
                }

                this.oauthMessageHandler = async(event) => {
                    if(event.origin !== backendOrigin || event.source !== this.oauthWindow ||
                        event.data === null || typeof event.data !== 'object' ||
                        event.data.type !== 'roblox-oauth-result') {
                        return;
                    }

                    this.cleanupRobloxOAuthWindow();
                    if(event.data.success !== true) {
                        this.notificationShow({
                            type: 'error',
                            message: event.data.message || 'Roblox sign-in failed. Please try again.'
                        });
                        return;
                    }

                    await this.authAcceptRobloxOAuth(event.data);
                };
                window.addEventListener('message', this.oauthMessageHandler);
                this.oauthWindow = window.open(oauthUrl, 'roblox-oauth', 'popup,width=560,height=720');
                if(this.oauthWindow === null) {
                    this.cleanupRobloxOAuthWindow();
                    this.notificationShow({ type: 'error', message: 'Allow pop-ups to sign in with Roblox.' });
                    return;
                }

                this.oauthWindowCheck = window.setInterval(() => {
                    if(this.oauthWindow !== null && this.oauthWindow.closed === true) {
                        this.cleanupRobloxOAuthWindow();
                    }
                }, 500);
            },
            cleanupRobloxOAuthWindow() {
                if(this.oauthMessageHandler !== null) {
                    window.removeEventListener('message', this.oauthMessageHandler);
                    this.oauthMessageHandler = null;
                }
                if(this.oauthWindowCheck !== null) {
                    window.clearInterval(this.oauthWindowCheck);
                    this.oauthWindowCheck = null;
                }
                this.oauthWindow = null;
            }
        },
        beforeDestroy() {
            this.cleanupRobloxOAuthWindow();
        }
    }
</script>

<style scoped>
    .login-roblox,
    .roblox-login {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
    }

    .roblox-info {
        width: 100%;
        margin-top: 35px;
        text-align: center;
        font-size: 14px;
        font-weight: 400;
        color: #49687d;
    }

    .roblox-buttons {
        width: 100%;
        display: flex;
        justify-content: center;
        margin-top: 35px;
    }

    .button-action {
        width: 180px;
        height: 54px;
        position: relative;
        filter: drop-shadow(0px 1px 3px rgba(0, 0, 0, 0.35)) drop-shadow(0px 4px 25px rgba(1, 230, 169, 0.15));
        transition: all .2s;
    }

    .button-action:hover {
        opacity: .8;
    }

    .button-action:active {
        scale: .9;
    }

    .button-action .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        font-size: 18px;
        font-weight: 600;
        color: #ffffff;
        background: linear-gradient(250deg, #00ffc2 0%, #00aa6d 100%);
        clip-path: polygon(11px 0, calc(100% - 11px) 0, 100% 25%, 100% 75%, calc(100% - 11px) 100%, 11px 100%, 0 75%, 0 25%);
    }

    .button-action:disabled {
        cursor: wait;
        opacity: .75;
    }

    @media only screen and (max-width: 430px) {
        .button-action {
            width: 100%;
        }
    }
</style>
