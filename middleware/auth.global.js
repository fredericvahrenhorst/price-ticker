export default defineNuxtRouteMiddleware(async(to) => {
    if (to.path === '/login') return undefined;
    const { loggedIn, fetch } = useUserSession();
    if (!loggedIn.value) await fetch();
    if (!loggedIn.value) return navigateTo('/login');
    return undefined;
});
