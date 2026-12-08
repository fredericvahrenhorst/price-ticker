import { createPinia, setActivePinia } from 'pinia';

export default defineNuxtPlugin({
    name: 'pinia',
    setup(nuxtApp) {
        const pinia = createPinia();
        nuxtApp.vueApp.use(pinia);
        setActivePinia(pinia);
        return { provide: { pinia } };
    },
    hooks: {
        'app:rendered': function clearPinia() {
            setActivePinia(undefined);
        },
    },
});
