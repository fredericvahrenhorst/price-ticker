import { defineStore } from 'pinia';

export default defineStore('products', {
    state: () => ({
        items: [],
        filter: 'all',
        loaded: false,
    }),
    getters: {
        visible(state) {
            return state.items.filter((item) => {
                if (state.filter === 'active') return item.active;
                if (state.filter === 'alarm') return item.alarmed;
                if (state.filter === 'error') return item.hasError;
                return true;
            });
        },
    },
    actions: {
        async load(fetcher = globalThis.$fetch) {
            this.items = await fetcher('/api/products');
            this.loaded = true;
        },
    },
});
