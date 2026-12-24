export const dash = '—'

const sizeUnits = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']

const speedUnits = ['B/s', 'kB/s', 'MB/s', 'GB/s', 'TB/s', 'PB/s']

function formatQuantity(n, base, units) {
    if (n == null || n < 0 || !Number.isFinite(n)) return dash
    let i = 0
    while (n >= base && i < units.length - 1) {
        n /= base
        i++
    }
    return Number(n.toFixed(i ? 2 : 0)) + ' ' + units[i]
}

export const bytes = (n) => formatQuantity(n, 1024, sizeUnits)

export const speed = (n) => formatQuantity(n, 1000, speedUnits)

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
