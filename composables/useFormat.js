export function useFormat() {
    const lang = useRuntimeConfig().public.lang === 'en' ? 'en-GB' : 'de-DE';
    function money(cents, currency = 'EUR') {
        if (cents == null) return '–';
        return new Intl.NumberFormat(lang, { style: 'currency', currency: currency || 'EUR' }).format(cents / 100);
    }
    function when(iso) {
        if (!iso) return '–';
        return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
    }
    function priceInput(cents) {
        if (cents == null) return '';
        return new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
    }
    return { money, when, priceInput };
}
