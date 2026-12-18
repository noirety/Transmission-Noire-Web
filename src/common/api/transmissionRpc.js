import {normalizeTrackerResults} from '../transfers/trackers.js'

// The UI uses Transmission 4.1 field names on both protocols.
const dash = (key) => key.replaceAll('_', '-')
const camel = (key) => key.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
const snake = (key) => key.replaceAll('-', '_').replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
const dashedTorrent = new Set(
    'download_dir peer_limit files_wanted files_unwanted priority_high priority_normal priority_low delete_local_data'.split(
        ' ',
    ),
)

function legacyKey(method, key) {
    if (method === 'session_set') return key.startsWith('seed_ratio') ? camel(key) : dash(key)
    if (method === 'torrent_get' && key === 'download_dir') return 'downloadDir'
    return dashedTorrent.has(key) ? dash(key) : camel(key)
}

function normalize(value) {
    if (Array.isArray(value)) return value.map(normalize)
    if (!value || typeof value !== 'object') return value
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [snake(k), normalize(v)]))
}

export function redact(message) {
    return String(message)
        .replace(/(?:https?|udp):\/\/[^\s"'<>]+/gi, (s) => {
            try {
                return new URL(s).hostname
            } catch {
                return '…'
            }
        })
        .replace(/((?:passkey|authkey|token|secret|password)=)[^\s&]+/gi, '$1…')
        .replace(/\b[a-f\d]{32,}\b/gi, '…')
}

export function isUncertainRpcError(error) {
    return error instanceof TypeError || error instanceof SyntaxError ||
        ['AbortError', 'TimeoutError'].includes(error.name) || /^HTTP 5\d\d\b/.test(error.message)
}

export class TransmissionRPC {
    constructor(url, transport = (...args) => fetch(...args)) {
        this.url = url
        this.transport = transport
        this.token = ''
        this.modern = false
        this.connectionRevision = 0
        this.sequence = 0
    }

    async call(method, params = {}) {
        if (
            (method.startsWith('queue_move') ||
                (method.startsWith('torrent_') && !['torrent_get', 'torrent_add'].includes(method))) &&
            (!Array.isArray(params.ids) || !params.ids.length)
        )
            throw new Error('Empty torrent selection')
        const id = ++this.sequence
        for (let attempt = 0; attempt < 2; attempt++) {
            const modern = this.modern
            const args = modern
                ? params
                : Object.fromEntries(
                    Object.entries(params).map(([k, v]) => [
                        legacyKey(method, k),
                        k === 'fields'
                            ? v.map((f) => legacyKey(method, f))
                            : k === 'ids' && v === 'recently_active'
                                ? 'recently-active'
                                : k === 'encryption' && v === 'allowed'
                                    ? 'tolerated'
                                    : v,
                    ]),
                )
            const result = await this.transport(this.url, {
                method: 'POST',
                credentials: 'same-origin',
                cache: 'no-store',
                signal: AbortSignal.timeout(15000),
                headers: {
                    'Content-Type': 'application/json',
                    ...(this.token && {'X-Transmission-Session-Id': this.token}),
                },
                body: JSON.stringify(
                    modern
                        ? {jsonrpc: '2.0', method, params: args, id}
                        : {method: dash(method), arguments: args, tag: id},
                ),
            })
            if (result.status === 409 && !attempt) {
                const token = result.headers.get('X-Transmission-Session-Id')
                if (!token) throw new Error('HTTP 409 · X-Transmission-Session-Id')
                const nextModern = parseInt(result.headers.get('X-Transmission-Rpc-Version') || '0', 10) >= 6
                if (token !== this.token || nextModern !== this.modern) this.connectionRevision++
                this.token = token
                this.modern = nextModern
                continue
            }
            if (!result.ok) throw new Error('HTTP ' + result.status + ' ' + result.statusText)
            const data = await result.json()
            if ((modern && (data.error || data.id !== id)) || (!modern && data.result !== 'success'))
                throw new Error(
                    redact(
                        data.error?.data?.error_string || data.error?.message || data.result || 'RPC response error',
                    ),
                )
            const response = modern ? data.result : normalize(data.arguments)
            if (method === 'torrent_get') response?.torrents?.forEach(normalizeTrackerResults)
            if (response?.encryption === 'tolerated') response.encryption = 'allowed'
            return response
        }
    }
}

export const listFields =
    'id hash_string status error error_string name size_when_done percent_done tracker_stats rate_download rate_upload eta upload_ratio uploaded_ever downloaded_ever added_date download_dir queue_position recheck_progress'.split(
        ' ',
    ).concat('peers_getting_from_us', 'peers_sending_to_us', 'webseeds_sending_to_us')

export function listArgs(version, incremental = false) {
    return {
        fields: version >= 16 ? [...listFields, 'labels'] : listFields,
        ...(incremental && {ids: 'recently_active'}),
    }
}
