export function host(s) {
    try {
        return new URL(s.includes('://') ? s : 'http://' + s).hostname.toLowerCase().replace(/\.$/, '')
    } catch {
        return ''
    }
}
