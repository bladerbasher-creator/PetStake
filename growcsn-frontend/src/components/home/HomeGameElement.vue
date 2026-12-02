<template>
    <router-link 
        v-bind:to="'/' + homeGetLink"
        class="home-game-element"
        v-bind:class="{ 'home-game-dice': game === 'dice' }"
        v-bind:aria-label="game === 'dice' ? 'Play Dice' : null"
        v-bind:style="{ 'height': homeHeight + 'px' }"
        ref="gameLink"
    >
        <img v-bind:src="homeImage" v-bind:alt="game === 'dice' ? 'Dice game' : ''" />
        <template v-if="game === 'dice'">
            <span class="dice-card-title">DICE</span>
            <span class="dice-card-featured">FEATURED</span>
        </template>
    </router-link>
</template>

<script>
    export default {
        name: 'HomePlaceholderElement',
        props: [
            'game'
        ],
        data() {
            return {
                homeHeight: 170
            }
        },
        computed: {
            homeImage() {
                if(this.game === 'dice') {
                    return require('@/assets/img/games/dice-card-art.png');
                }

                try {
                    return require('@/assets/img/games/backup/' + this.game + '.png');
                } catch (e) {
                    try {
                        return require('@/assets/img/games/backup/' + this.game + '.webp');
                    } catch (error) {
                        return require('@/assets/img/games/backup/placeholder.webp');
                    }
                }
            },
            homeGetLink() {
                let link = this.game;

                if(link === 'cases') { link = 'unbox'; }

                return link;
            }
        },
        methods: {
            homeSetHeight() {
                const ref = this.$refs.gameLink;
                const element = ref && ref.$el ? ref.$el : ref;
                if (!element) { return; }
                this.homeHeight = Number(element.getBoundingClientRect().width * 0.574324).toFixed(4);
            }
        },
        mounted() {
            window.addEventListener('resize', this.homeSetHeight);
            this.homeSetHeight();
        },
        destroyed() { 
            window.removeEventListener('resize', this.homeSetHeight); 
        }
    }
</script>

<style scoped>
    a.home-game-element {
        height: 150px;
        width: calc(25% - 18px);
        margin-top: 25px;
        margin-right: 24px;
        transition: transform 0.3s ease;
    }

    a.home-game-element:hover {
        transform: scale(1.03);
    }

    a.home-game-element:nth-child(1),
    a.home-game-element:nth-child(2),
    a.home-game-element:nth-child(3),
    a.home-game-element:nth-child(4) {
        margin-top: 0;
    }

    a.home-game-element:nth-child(4n) {
        margin-right: 0;
    }

    a.home-game-element img {
        width: 100%;
        height: 100%;
    }

    a.home-game-element.home-game-dice {
        position: relative;
        overflow: hidden;
        clip-path: polygon(18px 0, calc(100% - 18px) 0, 100% 25%, 100% 75%, calc(100% - 18px) 100%, 18px 100%, 0 75%, 0 25%);
    }

    a.home-game-element.home-game-dice::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(0, 8, 18, .45), transparent 42%, rgba(0, 8, 18, .16));
    }

    a.home-game-element.home-game-dice img {
        object-fit: cover;
        object-position: center 47%;
        transition: transform .3s ease;
    }

    a.home-game-element.home-game-dice:hover img {
        transform: scale(1.05);
    }

    a.home-game-element.home-game-dice .dice-card-title {
        position: absolute;
        top: 5%;
        left: 0;
        width: 100%;
        z-index: 1;
        color: #fff;
        text-align: center;
        font-size: clamp(20px, 2.4vw, 34px);
        font-weight: 900;
        letter-spacing: .08em;
        text-shadow: 0 3px 4px rgba(0, 0, 0, .7), 0 0 18px rgba(0, 255, 194, .45);
    }

    a.home-game-element.home-game-dice .dice-card-featured {
        width: 52%;
        height: 24px;
        position: absolute;
        bottom: 6px;
        left: 50%;
        z-index: 1;
        display: flex;
        justify-content: center;
        align-items: center;
        transform: translateX(-50%);
        color: #fff;
        background: linear-gradient(255deg, #00ffc2 0%, #00aa6d 100%);
        clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 25%, 100% 75%, calc(100% - 8px) 100%, 8px 100%, 0 75%, 0 25%);
        font-size: 12px;
        font-weight: 900;
    }

    @media only screen and (max-width: 1050px) {

        a.home-game-element {
            width: calc(25% - 11.25px);
            margin-right: 15px;
        }

    }

    @media only screen and (max-width: 800px) {

        a.home-game-element {
            width: calc(50% - 7.5px);
            margin-top: 15px;
        }

        a.home-game-element.home-game-dice .dice-card-featured {
            height: 21px;
            font-size: 10px;
        }

        a.home-game-element:nth-child(3),
        a.home-game-element:nth-child(4) {
            margin-top: 15px;
        }

        a.home-game-element:nth-child(2n) {
            margin-right: 0;
        }
    }

    @media only screen and (max-width: 450px) {

        a.home-game-element {
            height: 95px;
        }

        a.home-game-element.home-game-dice .dice-card-title {
            font-size: 18px;
        }

        a.home-game-element.home-game-dice .dice-card-featured {
            height: 18px;
            font-size: 9px;
        }

    }
</style>