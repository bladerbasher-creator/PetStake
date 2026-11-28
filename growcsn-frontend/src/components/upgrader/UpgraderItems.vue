<template>
    <div class="upgrader-items">
        <div class="items-header">
            <UpgraderFilterSearch />

            <div class="header-filters">
                <UpgraderFilterAmount />
                <UpgraderFilterSort />
            </div>
        </div>
        <div class="items-content">
            <transition name="fade" mode="out-in">
                <div v-if="!ps99CatalogLoaded && !ps99CatalogError" class="content-loading" key="loading">

                    <LoadingAnimation />

                </div>
                <div v-else-if="ps99CatalogError && !ps99CatalogLoaded" class="content-empty" role="alert" key="error">
                    Unable to load pet catalog: {{ ps99CatalogError }}
                </div>
                <div v-else-if="visiblePetList.length > 0" class="content-list" key="data">

                    <UpgraderItemElement v-for="item in visiblePetList" v-bind:key="item._id" v-bind:item="item" />

                </div>
                <div v-else class="content-empty" key="empty">No pets found.</div>
            </transition>
        </div>
        <button v-if="hasMorePets" class="content-load-more" type="button" @click="loadMorePets">SHOW MORE PETS</button>
    </div>
</template>

<script>
    import { mapGetters } from 'vuex';
    import LoadingAnimation from '@/components/LoadingAnimation';
    import UpgraderFilterSearch from '@/components/upgrader/UpgraderFilterSearch';
    import UpgraderFilterAmount from '@/components/upgrader/UpgraderFilterAmount';
    import UpgraderFilterSort from '@/components/upgrader/UpgraderFilterSort';
    import UpgraderItemElement from '@/components/upgrader/UpgraderItemElement';

    export default {
        name: 'UpgraderItems',
        components: {
            LoadingAnimation,
            UpgraderFilterSearch,
            UpgraderFilterAmount,
            UpgraderFilterSort,
            UpgraderItemElement
        },
        data() {
            return {
                visibleCount: 105
            }
        },
        methods: {
            loadMorePets() {
                this.visibleCount += 105;
            }
        },
        computed: {
            ...mapGetters([
                'upgraderFilterSearch',
                'upgraderFilterAmount',
                'upgraderFilterSort',
                'ps99CatalogItems'
            ]),
            ps99CatalogLoaded() {
                return this.$store.state.ps99Catalog.loaded;
            },
            ps99CatalogError() {
                return this.$store.state.ps99Catalog.error;
            },
            filteredPets() {
                const search = this.upgraderFilterSearch.trim().toLowerCase();
                const ranges = {
                    '0 - 1B': [0, 1000000000],
                    '1B - 10B': [1000000000, 10000000000],
                    '10B - 100B': [10000000000, 100000000000],
                    '+100B': [100000000000, Infinity]
                };
                const range = ranges[this.upgraderFilterAmount];
                const pets = this.ps99CatalogItems
                    .filter(pet => pet.value_available !== false)
                    .map(pet => {
                        const variants = Array.isArray(pet.variants) ? pet.variants : [];
                        const variant = variants.find(value => value.value_available !== false && Number(value.tokens) > 0);
                        return {
                            _id: pet.slug || (variant && variant.id) || pet.name,
                            name: pet.display_name || pet.name,
                            image: pet.image_url || (variant && variant.image_url) || '',
                            amountFixed: Number((variant && variant.tokens) || 0),
                            valueLabel: (variant && variant.value_label) || pet.value_label || ''
                        };
                    })
                    .filter(pet => pet._id && pet.name && pet.amountFixed > 0)
                    .filter(pet => !search || pet.name.toLowerCase().includes(search))
                    .filter(pet => !range || (pet.amountFixed >= range[0] && pet.amountFixed < range[1]));

                pets.sort((left, right) => this.upgraderFilterSort === 'lowest'
                    ? left.amountFixed - right.amountFixed
                    : right.amountFixed - left.amountFixed);
                return pets;
            },
            visiblePetList() {
                return this.filteredPets.slice(0, this.visibleCount);
            },
            hasMorePets() {
                return this.filteredPets.length > this.visibleCount;
            }
        },
        watch: {
            upgraderFilterSearch() {
                this.visibleCount = 105;
            },
            upgraderFilterAmount() {
                this.visibleCount = 105;
            },
            upgraderFilterSort() {
                this.visibleCount = 105;
            }
        }
    }
</script>

<style scoped>
    .upgrader-items {
        width: 1200px;
        margin-top: 35px;
        padding-top: 20px;
        border-top: 1px solid rgba(41, 114, 169, 0.16);
    }

    .upgrader-items .items-header {
        width: 100%;
        display: flex;
        justify-content: space-between;
    }

    .upgrader-items .header-filters {
        display: flex;
    }

    .upgrader-items .items-content {
        width: 100%;
        margin-top: 20px;
    }

    .upgrader-items .content-loading {
        width: 100%;
        height: 330px;
        display: flex;
        justify-content: center;
        align-items: center;
    }

    .upgrader-items .content-loading.fade-leave-active {
        transition: opacity 0.5s;
    }

    .upgrader-items .content-loading.fade-leave-to {
        opacity: 0;
    }

    .upgrader-items .content-list {
        width: 100%;
        display: flex;
        flex-wrap: wrap;
    }

    .upgrader-items .content-empty {
        width: 100%;
        height: 220px;
        display: flex;
        justify-content: center;
        align-items: center;
        text-transform: uppercase;
        font-size: 12px;
        font-weight: 600;
        color: #5e768e;
    }

    .upgrader-items .content-load-more {
        display: block;
        margin: 20px auto 0;
        padding: 12px 24px;
        border: 1px solid rgba(62, 109, 146, 0.5);
        border-radius: 6px;
        color: #b7d2e7;
        background: #09263f;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
    }

    .upgrader-items .content-load-more:hover {
        border-color: #00ffc2;
        color: #00ffc2;
    }

    .upgrader-items .content-list.fade-enter-active,
    .upgrader-items .content-empty.fade-enter-active {
        transition: opacity 0.5s;
    }

    .upgrader-items .content-list.fade-enter-from,
    .upgrader-items .content-empty.fade-enter-from {
        opacity: 0;
    }
</style>