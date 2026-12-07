export const dash = '—'

export function bytes(n) {
    if (n == null || n < 0 || !Number.isFinite(n)) return dash
    const i = n ? Math.min(5, Math.floor(Math.log(n) / Math.log(1000))) : 0
    return Number((n / 1000 ** i).toFixed(i ? 2 : 0)) + ' ' + ['B', 'kB', 'MB', 'GB', 'TB', 'PB'][i]
}

export const speed = (n) => (n == null ? dash : bytes(n) + '/s')

export const ratio = (n) => (n === -2 || n === Infinity ? '∞' : n >= 0 && n != null ? n.toFixed(2) : dash)

export const date = (n, lang) =>
    n > 0 ? new Date(n * 1000).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB', {hour12: false}) : dash

export const duration = (n) =>
    n == null || n < 0
        ? dash
        : n >= 86400
            ? Math.floor(n / 86400) + 'd ' + Math.floor((n % 86400) / 3600) + 'h'
            : n >= 3600
                ? Math.floor(n / 3600) + 'h ' + Math.floor((n % 3600) / 60) + 'm'
                : n >= 60
                    ? Math.floor(n / 60) + 'm'
                    : Math.floor(n) + 's'
