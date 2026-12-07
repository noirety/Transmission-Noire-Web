export function validTrackers(text) {
    return text.split(/\r?\n/).every((s) => {
        if (!s.trim()) return true
        try {
            return ['http:', 'https:', 'udp:'].includes(new URL(s.trim()).protocol)
        } catch {
            return false
        }
    })
}

export function validName(value) {
    return !!value.trim() && !['.', '..'].includes(value.trim()) && !/[\/\\\0]/.test(value)
}
