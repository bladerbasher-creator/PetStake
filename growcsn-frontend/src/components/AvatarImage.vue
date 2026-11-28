<template>
    <div class="avatar-image">
        <img :src="avatarImageSrc" @error="avatarImageError()" alt="avatar" />
    </div>
</template>

<script>
    import avatarFallback from '@/assets/img/avatar/1.webp';

    export default {
        name: 'AvatarImage',
        props: ['image'],
        data() {
            return {
                avatarImage: null,
                serverUrl: process.env.VUE_APP_BACKEND_URL,
            }
        },
        computed: {
            avatarImageSrc() {
                if(this.avatarImage !== null) {
                    return this.avatarImage;
                }
                return this.getAvatarSrc(this.image);
            }
        },
        watch: {
            image: {
                immediate: true,
                handler(image) {
                    this.avatarImage = this.getAvatarSrc(image);
                }
            }
        },
        methods: {
            avatarImageError() {
                if(this.avatarImage !== avatarFallback) {
                    this.avatarImage = avatarFallback;
                }
            },
            getAvatarSrc(image) {
                if(image === undefined || image === null || image === '') {
                    return avatarFallback;
                }

                if(typeof image === 'string' && (image.startsWith('http://') || image.startsWith('https://'))) {
                    return image;
                }

                return this.serverUrl + image;
            }
        }
    }
</script>

<style scoped>
    .avatar-image {
        overflow: hidden;
        width: 100%;
        height: 100%; 
        border-radius: 100%;
    }

    .avatar-image img {
        display: block;
        width: 100% !important;
        height: 100% !important;
        object-fit: cover;
    }
</style>
