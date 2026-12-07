export const persist = {
    read(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem('transmission.web.1.' + key)) ?? fallback
        } catch {
            return fallback
        }
    },
    write(key, value) {
        try {
            localStorage.setItem('transmission.web.1.' + key, JSON.stringify(value))
            return true
        } catch {
            return false
        }
    },
}
