<template>
    <button
        class="upgrader-item-element"
        v-bind:class="{ 'element-selected': isSelected }"
        v-bind:disabled="selectionLimitReached && !isSelected"
        v-bind:aria-pressed="isSelected"
        v-bind:aria-label="(isSelected ? 'Remove ' : 'Select ') + item.name"
        type="button"
        v-on:click="toggleSelected"
    >
        <div class="element-inner">
            <div class="inner-name">{{item.name}}</div>
            <div class="inner-image">
                <img v-bind:src="localImage(item.image)" v-bind:alt="item.name" @error="onImgError($event)" />
            </div>
            <div class="inner-price">
                <img src="@/assets/img/icons/coin.svg" alt="icon" />
                <div class="price-value">
                    <span>{{ item.valueLabel || upgraderFormatValue(item.amountFixed) }}</span>
                </div>
            </div>
            <div v-if="isSelected" class="inner-selected">SELECTED</div>
        </div>
    </button>
</template>

<script>
    import { mapGetters, mapActions } from 'vuex';
    import placeholder from '@/assets/img/anon.png';
    import ps99PetImage from '@/utils/ps99PetImage';

    export default {
        name: 'UpgraderItemElement',
        props: [
            'item'
        ],
        computed: {
            ...mapGetters([
                'upgraderSelected'
            ]),
            isSelected() {
                return this.upgraderSelected.some(pet => pet._id === this.item._id);
            },
            selectionLimitReached() {
                return this.upgraderSelected.length >= 10;
            }
        },
        methods: {
            ...mapActions([
                'upgraderToggleSelected'
            ]),
            upgraderFormatValue(value) {
                return this.$formatGemValue(value);
            },
            localImage(src) {
                return ps99PetImage(src) || placeholder;
            },
            onImgError(event) {
                if(event.target.dataset.fallback !== 'true') {
                    event.target.dataset.fallback = 'true';
                    event.target.src = placeholder;
                }
            },
            toggleSelected() {
                this.upgraderToggleSelected(this.item);
            }
        }
    }
</script>

<style scoped>
    button.upgrader-item-element {
        width: calc(14.28% - 4.28px);
        position: relative;
        margin-bottom: 5px;
        margin-right: 5px;
        padding: 1px;
        border: 0;
        color: inherit;
        text-align: inherit;
        background: transparent;
        cursor: pointer;
        z-index: 1;
    }

    button.upgrader-item-element:nth-child(7n) {
        margin-right: 0;
    }

    .upgrader-item-element:before {
        content: '';
        width: 100%;
        height: 100%;
        position: absolute;
        top: 0;
        left: 0;
        background: linear-gradient(223deg, rgba(66, 107, 252, 0.35) 0%, rgb(66, 107, 252, 0.6) 100%);
        z-index: -1;
    }

    .upgrader-item-element.element-selected:before {
        background: linear-gradient(223deg, rgba(46, 202, 146, 0.35) 0%, rgb(46, 202, 146, 0.6) 100%);
    }

    .upgrader-item-element .element-inner {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        padding: 15px 0;
        background: radial-gradient(80% 80% at 50.00% 50.00%, rgb(66, 107, 252, 0.2) 0%, rgba(0, 0, 0, 0.00) 100%), 
                    linear-gradient(223deg, rgba(5, 29, 48, 0.35) 0%, rgba(31, 99, 153, 0.09) 50%, rgba(5, 29, 48, 0.35) 100%),
                    repeating-linear-gradient(-55deg, transparent, transparent 5px, rgba(2, 21, 36, 0.25) 5px, rgba(2, 21, 36, 0.25) 10px), #042037;
    }

    .upgrader-item-element.element-selected .element-inner {
        background: radial-gradient(80% 80% at 50.00% 50.00%, rgb(46, 202, 146, 0.2) 0%, rgba(0, 0, 0, 0.00) 100%), 
                    linear-gradient(223deg, rgba(5, 29, 48, 0.35) 0%, rgba(31, 99, 153, 0.09) 50%, rgba(5, 29, 48, 0.35) 100%),
                    repeating-linear-gradient(-55deg, transparent, transparent 5px, rgba(2, 21, 36, 0.25) 5px, rgba(2, 21, 36, 0.25) 10px), #042037;
    }

    .upgrader-item-element .inner-name {
        height: 38px;
        text-align: center;
        font-size: 14px;
        font-weight: 600;
        color: #5e768e;
    }

    .upgrader-item-element .inner-image {
        height: 74px;
        display: flex;
        justify-content: center;
        align-items: center;
        margin-top: 15px;
    }

    .upgrader-item-element .inner-image img {
        width: 106px;
    }

    .upgrader-item-element .inner-price {
        display: flex;
        align-items: center;
        margin-top: 16px;
    }

    .upgrader-item-element .inner-price img {
        width: 18px;
        height: 18px;
        margin-right: 8px;
    }

    .upgrader-item-element .price-value {
        font-size: 10px;
        font-weight: 600;
        color: #bbbfd0;
    }

    .upgrader-item-element .price-value span {
        font-size: 14px;
        font-weight: 800;
        color: #ffffff;
    }

    .upgrader-item-element .inner-selected {
        margin-top: 5px;
        color: #00ffc2;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.4px;
    }

    .upgrader-item-element:disabled {
        cursor: not-allowed;
        opacity: 0.5;
    }

    .upgrader-item-element:focus-visible {
        outline: 2px solid #00ffc2;
        outline-offset: 2px;
    }

    @media only screen and (max-width: 1100px) {

        button.upgrader-item-element {
            width: calc(33.33% - 2.66px);
        }

        button.upgrader-item-element:nth-child(4n) {
            margin-right: 4px;
        }

        button.upgrader-item-element:nth-child(3n) {
            margin-right: 0;
        }

    }
</style>