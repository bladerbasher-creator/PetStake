const PS99_IMAGE_ORIGIN = 'https://petsimulatorvalues.com';
const PS99_IMAGE_PATH = '/Admin/Image/Value/';

export default function ps99PetImage(src) {
    if (!src) return '';

    try {
        const imageUrl = new URL(src);
        if (imageUrl.origin === PS99_IMAGE_ORIGIN && imageUrl.pathname.startsWith(PS99_IMAGE_PATH)) {
            const backendUrl = (process.env.VUE_APP_BACKEND_URL || '').replace(/\/$/, '');
            return `${backendUrl}/catalog/ps99/image?url=${encodeURIComponent(imageUrl.href)}`;
        }
    } catch (error) {
        return src;
    }

    return src;
}
