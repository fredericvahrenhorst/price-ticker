export function buildSelector(source) {
    const key = String(source.selectorKey || '').trim();
    if (source.match === 'attribute') {
        const name = key;
        const value = String(source.selectorValue || '').trim();
        return `[${name}="${escapeCss(value)}"]`;
    }
    if (source.match === 'classContains') return `[class*="${escapeCss(key)}"]`;
    return key;
}

export function readSpec(source) {
    if (source.read === 'attribute') return { kind: 'attribute', name: String(source.readAttribute || '').trim() };
    return { kind: 'text' };
}

function escapeCss(value) {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}
