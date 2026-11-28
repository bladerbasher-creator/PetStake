<template>
    <div
        class="upgrader-filter-sort"
        v-bind:class="{ 'sort-open': upgraderDropdown }"
        v-on:keydown.esc.stop="upgraderDropdown = false"
    >
        <button
            class="sort-toggle"
            type="button"
            aria-haspopup="menu"
            v-bind:aria-expanded="upgraderDropdown"
            v-on:click="upgraderToggleDropdown"
        >
            <div class="button-inner">
                <div class="inner-value">
                    <svg width="17" height="17" viewBox="0 0 17 17" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0.0747223 0.4245C0.135935 0.297432 0.231739 0.1902 0.351135 0.115113C0.47053 0.0400265 0.608678 0.000128836 0.749722 5.28408e-08H15.7497C15.891 -5.29869e-05 16.0295 0.0398245 16.1492 0.115037C16.2688 0.19025 16.3648 0.297738 16.426 0.425114C16.4872 0.55249 16.5112 0.694571 16.4952 0.834984C16.4792 0.975398 16.4238 1.10843 16.3355 1.21875L10.4997 8.51325V15.75C10.4998 15.8983 10.4558 16.0433 10.3734 16.1667C10.2911 16.29 10.174 16.3862 10.037 16.443C9.94597 16.4809 9.84831 16.5003 9.74972 16.5C9.55082 16.5 9.36009 16.4209 9.21947 16.2803L6.21947 13.2803C6.07881 13.1396 5.99976 12.9489 5.99972 12.75V8.51325L0.163973 1.21875C0.0757275 1.10824 0.0205265 0.975038 0.00473404 0.834504C-0.0110569 0.693971 0.0132046 0.551837 0.0747223 0.4245Z" />
                    </svg>
                    SORT BY:
                    <span>{{ sortLabel }}</span>
                </div>
                <svg class="toggle-icon" width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9.5176 1.66411e-06L0.482354 8.43375e-08C0.0547936 9.58042e-09 -0.16302 0.516304 0.143533 0.822859L4.66115 5.34052C4.8467 5.52607 5.15325 5.52607 5.33888 5.34052L9.8565 0.822861C10.163 0.516306 9.94516 1.73887e-06 9.5176 1.66411e-06Z" />
                </svg>
            </div>
        </button>
        <div v-if="upgraderDropdown" class="sort-menu" role="menu" aria-label="Sort pets by value">
            <button
                type="button"
                role="menuitemradio"
                v-bind:class="{ 'sort-option-active': upgraderFilterSort === 'highest' }"
                v-bind:aria-checked="upgraderFilterSort === 'highest'"
                v-on:click="upgraderSelectSort('highest')"
            >
                <span class="sort-option-name">Highest</span>
                <span class="sort-option-description">Most valuable first</span>
            </button>
            <button
                type="button"
                role="menuitemradio"
                v-bind:class="{ 'sort-option-active': upgraderFilterSort === 'lowest' }"
                v-bind:aria-checked="upgraderFilterSort === 'lowest'"
                v-on:click="upgraderSelectSort('lowest')"
            >
                <span class="sort-option-name">Lowest</span>
                <span class="sort-option-description">Least valuable first</span>
            </button>
        </div>
    </div>
</template>

<script>
    import { mapGetters, mapActions } from 'vuex';

    export default {
        name: 'UpgraderFilterSort',
        data() {
            return {
                upgraderDropdown: false
            }
        },
        methods: {
            ...mapActions([
                'upgraderSetFilterSort'
            ]),
            upgraderToggleDropdown() {
                this.upgraderDropdown = !this.upgraderDropdown;
            },
            upgraderSelectSort(value) {
                this.upgraderSetFilterSort(value);
                this.upgraderDropdown = false;
            },
            upgraderHandleOutsideClick(event) {
                if(!this.$el.contains(event.target)) {
                    this.upgraderDropdown = false;
                }
            }
        },
        computed: {
            ...mapGetters([
                'upgraderFilterSort'
            ]),
            sortLabel() {
                return this.upgraderFilterSort === 'lowest' ? 'LOWEST' : 'HIGHEST';
            }
        },
        mounted() {
            document.addEventListener('click', this.upgraderHandleOutsideClick);
        },
        beforeDestroy() {
            document.removeEventListener('click', this.upgraderHandleOutsideClick);
        }
    }
</script>

<style scoped>
    .upgrader-filter-sort {
        width: 190px;
        height: 47px;
        position: relative;
        z-index: 5;
        filter: drop-shadow(0px 1px 5px rgba(0, 0, 0, 0.1));
    }

    .upgrader-filter-sort .sort-toggle {
        width: 100%;
        height: 100%;
        position: relative;
        padding: 1px;
        border: 0;
        background: transparent;
        cursor: pointer;
    }

    .upgrader-filter-sort .sort-toggle::before {
        content: '';
        width: 100%;
        height: 100%;
        position: absolute;
        top: 0;
        left: 0;
        background: #092a45;
        clip-path: polygon(9px 0, calc(100% - 9px) 0, 100% 25%, 100% 75%, calc(100% - 9px) 100%, 9px 100%, 0 75%, 0 25%);
    }

    .upgrader-filter-sort .button-inner {
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0 15px;
        background-color: #09263f;
        clip-path: polygon(9px 0, calc(100% - 9px) 0, 100% 25%, 100% 75%, calc(100% - 9px) 100%, 9px 100%, 0 75%, 0 25%);
    }

    .upgrader-filter-sort .button-inner svg.toggle-icon {
        width: 9px;
        fill: #bbbfd0;
        transition: transform 0.2s ease;
    }

    .upgrader-filter-sort.sort-open .button-inner svg.toggle-icon {
        transform: rotate(180deg);
    }

    .upgrader-filter-sort .inner-value {
        display: flex;
        align-items: center;
        font-size: 12px;
        font-weight: 600;
        color: #49687d;
    }

    .upgrader-filter-sort .inner-value svg {
        width: 12px;
        margin-right: 8px;
        fill: #01e0a3;
    }

    .upgrader-filter-sort .inner-value span {
        margin-left: 5px;
        font-weight: 700;
        color: #01e0a3;
    }

    .upgrader-filter-sort .sort-menu {
        width: calc(100% - 18px);
        position: absolute;
        top: 51px;
        left: 9px;
        padding: 4px;
        border: 1px solid rgba(17, 69, 104, 0.8);
        border-radius: 8px;
        background: #061d30;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
        z-index: 10;
    }

    .upgrader-filter-sort .sort-menu button {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 9px 10px;
        border: 0;
        border-radius: 5px;
        color: #d7e8f4;
        text-align: left;
        background: transparent;
        cursor: pointer;
    }

    .upgrader-filter-sort .sort-menu button:hover,
    .upgrader-filter-sort .sort-menu button.sort-option-active {
        background: rgba(0, 255, 194, 0.09);
    }

    .upgrader-filter-sort .sort-option-name {
        font-size: 12px;
        font-weight: 800;
        text-transform: uppercase;
    }

    .upgrader-filter-sort .sort-option-active .sort-option-name {
        color: #00ffc2;
    }

    .upgrader-filter-sort .sort-option-description {
        color: #6f8ba3;
        font-size: 10px;
    }

    .upgrader-filter-sort .sort-toggle:focus-visible,
    .upgrader-filter-sort .sort-menu button:focus-visible {
        outline: 2px solid #00ffc2;
        outline-offset: 2px;
    }

    @media only screen and (max-width: 750px) {
        .upgrader-filter-sort {
            width: calc(50% - 5px);
            margin-top: 8px;
        }
    }

    @media only screen and (max-width: 500px) {
        .upgrader-filter-sort {
            width: 100%;
        }
    }
</style>
