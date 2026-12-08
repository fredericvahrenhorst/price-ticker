export function objectId(event) {
    const id = getRouterParam(event, 'id');
    if (!/^[a-f\d]{24}$/i.test(id || '')) {
        throw createError({ statusCode: 400, statusMessage: t('errors.badInput') });
    }
    return id;
}
