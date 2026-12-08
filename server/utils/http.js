export function parseBody(schema, data) {
    const result = schema.safeParse(data);
    if (!result.success) {
        throw createError({
            statusCode: 400,
            statusMessage: t('errors.badInput'),
            data: { fields: result.error.flatten().fieldErrors },
        });
    }
    return result.data;
}
