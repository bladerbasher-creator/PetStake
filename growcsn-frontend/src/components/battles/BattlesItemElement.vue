<template>
    <div class="battles-item-element" v-bind:class="['element-' + item.color]">
        <div class="element-inner">
            <div class="inner-name">{{ getItemName(item) }}</div>
            <div class="inner-image">
                <img v-bind:src="getItemImage(item)" @error="onImgError($event)" />
            </div>
            <div class="inner-price">
                <img src="@/assets/img/icons/coin.svg" alt="icon" />
                <div class="price-value">
                    {{ battlesFormatGemValue(getItemAmount(item) * 1) }}
                </div>
            </div>
        </div>
    </div>
</template>

<script>
    import ps99PetImage from '@/utils/ps99PetImage';

    export default {
        name: 'BattlesItemElement',
        props: ['item'],
        methods: {
            battlesFormatGemValue(value) {
                return this.$formatGemValue(value);
            },
            localImage(src) {
                if(!src) return '';
                try {
                    const petImage = ps99PetImage(src);
                    if (petImage !== src) return petImage;
                    if(src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) {
                        return src;
                    }
                    const baseUrl = process.env.BASE_URL || '/';
                    return `${baseUrl.replace(/\/$/, '')}/${src.replace(/^\//, '')}`;
                } catch (e) {
                    return src;
                }
            },
            getItemName(item) {
                if(!item) { return 'Unknown'; }
                if(item.item && item.item.name) { return item.item.name; }
                if(item.name) { return item.name; }
                if(item.item_name) { return item.item_name; }
                if(item.item && item.item.item_name) { return item.item.item_name; }
                return 'Unknown';
            },
            getItemImage(item) {
                if(!item) { return ''; }
                const src = item.item && item.item.image ? item.item.image
                    : item.item && item.item.item_image ? item.item.item_image
                    : item.image ? item.image
                    : item.item_image ? item.item_image
                    : '';
                return this.localImage(src);
            },
            getItemAmount(item) {
                if(!item) { return 0; }
                if(item.item && item.item.amountFixed) { return Number(item.item.amountFixed); }
                if(item.amountFixed) { return Number(item.amountFixed); }
                if(item.item && item.item.item_value) { return Number(item.item.item_value); }
                if(item.item_value) { return Number(item.item_value); }
                return 0;
            },
            onImgError(event) {
                event.target.onerror = null;
                event.target.src = require('@/assets/img/cashier/placeholder.png');
            }
        }
    }
</script>

<style scoped>
    .battles-item-element {
        width: calc(25% - 3px);
        position: relative;
        margin-bottom: 4px;
        margin-right: 4px;
        padding: 1px;
        z-index: 1;
    }

    .battles-game.game-3 .battles-item-element {
        width: calc(33.33% - 2.66px);
    }

    .battles-game.game-4 .battles-item-element {
        width: calc(50% - 2px);
    }

    .battles-game.game-2 .battles-item-element:nth-child(4n) {
        margin-right: 0;
    }

    .battles-game.game-3 .battles-item-element:nth-child(3n) {
        margin-right: 0;
    }

    .battles-game.game-4 .battles-item-element:nth-child(2n) {
        margin-right: 0;
    }

    .battles-item-element:before {
        content: '';
        width: 100%;
        height: 100%;
        position: absolute;
        top: 0;
        left: 0;
        background: #0a273f;
        z-index: -1;
    }

    .battles-item-element.element-blue:before {
    }

    .battles-item-element.element-purple:before {
    }

    .battles-item-element.element-green:before {
    }

    .battles-item-element.element-red:before {
    }

    .battles-item-element.element-yellow:before {
    }

    .battles-item-element .element-inner {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        padding: 15px 0;
    }

    .battles-item-element.element-blue .element-inner {
    }

    .battles-item-element.element-purple .element-inner {
    }

    .battles-item-element.element-green .element-inner {
    }

    .battles-item-element.element-red .element-inner {
    }

    .battles-item-element.element-yellow .element-inner {
    }

    .battles-item-element .inner-name {
        height: 38px;
        text-align: center;
        font-size: 14px;
        font-weight: 600;
        color: #5e768e;
    }

    .battles-item-element .inner-image {
        height: 74px;
        display: flex;
        justify-content: center;
        align-items: center;
        margin-top: 15px;
    }

    .battles-item-element .inner-image img {
        width: 80px;
        image-rendering: pixelated;
    }

    .battles-item-element .inner-price {
        display: flex;
        align-items: center;
        margin-top: 10px;
    }

    .battles-item-element .inner-price img {
        width: 18px;
        height: 18px;
        margin-right: 8px;
    }

    .battles-item-element .price-value {
        font-size: 10px;
        font-weight: 600;
        color: #bbbfd0;
    }

    .battles-item-element .price-value span {
        font-size: 14px;
        font-weight: 800;
        color: #ffffff;
    }

    @media only screen and (max-width: 1100px) {

        .battles-item-element {
            width: calc(33.33% - 2.66px);
        }

        .battles-item-element:nth-child(4n) {
            margin-right: 4px;
        }

        .battles-item-element:nth-child(3n) {
            margin-right: 0;
        }

    }
</style>