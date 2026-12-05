/** Never use a rounded numeric ID to identify or merge account sessions. */
export function parseUserId(value) {
    if (typeof value === 'string')
        return value.length ? value : undefined;
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? String(value) : undefined;
}
//# sourceMappingURL=identity.js.map