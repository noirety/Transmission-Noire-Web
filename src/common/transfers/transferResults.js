import {isUncertainRpcError, redact} from '../api/transmissionRpc.js'
import {runTransferAction} from './transferActions.js'

export const transferActionStateLabels = {
    confirmed: 'actions.result.confirmed',
    submitted: 'actions.result.submitted',
    verifying: 'actions.result.inVerification',
    announce_observed: 'actions.result.announceObserved',
    pending: 'actions.result.unconfirmed',
    failed: 'actions.result.failed',
    missing: 'common.torrentRemoved',
    skipped: 'actions.result.skipped',
}

const successfulStates = new Set(['confirmed', 'submitted', 'verifying', 'announce_observed'])

export function isSuccessfulTransferResult(result) {
    return successfulStates.has(result?.state)
}

const resultFields = {
    location: ['download_dir', 'error', 'error_string'],
    labels: ['labels'],
    uploadLimit: ['upload_limited', 'upload_limit'],
    remove: [],
    delete: ['error', 'error_string'],
    start: ['status', 'error', 'error_string'],
    now: ['status', 'error', 'error_string'],
    stop: ['status'],
    verify: ['status'],
    rename: ['name'],
    announce: ['tracker_stats'],
    top: ['queue_position'],
    up: ['queue_position'],
    down: ['queue_position'],
    bottom: ['queue_position'],
}

function comparablePath(path) {
    if (/^[a-z]:[\\/]|^\\\\/i.test(path)) return path.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase()
    return path.replace(/\/+$/, '') || '/'
}

function expectedLabels(row, {mode, labels}) {
    if (mode === 'replace') return new Set(labels)
    return new Set(mode === 'add' ? [...row.labels, ...labels] : row.labels.filter((label) => !labels.includes(label)))
}

function checkResult(action, before, after, options) {
    if (after?.error === 3 && (before.error !== 3 || after.error_string !== before.error_string)) return 'failed'
    if (action === 'remove' || action === 'delete') return after ? 'pending' : 'confirmed'
    if (!after) return 'missing'
    switch (action) {
        case 'rename':
            return after.name === options.value.trim() ? 'confirmed' : 'pending'
        case 'announce':
            return after.tracker_stats?.some((tracker) => tracker.last_announce_time > (before.lastAnnounceTime ?? 0))
                ? 'announce_observed' : 'pending'
        case 'location':
            return after.download_dir && comparablePath(after.download_dir) === comparablePath(options.value.trim())
                ? 'confirmed' : 'pending'
        case 'labels': {
            const expected = expectedLabels(before, options)
            return after.labels?.length === expected.size && after.labels.every((label) => expected.has(label))
                ? 'confirmed' : 'pending'
        }
        case 'uploadLimit':
            return after.upload_limited && after.upload_limit === options.uploadLimit ? 'confirmed' : 'pending'
        case 'start':
            return after.status > 0 ? 'confirmed' : 'submitted'
        case 'now':
            return [4, 6].includes(after.status) ? 'confirmed' : 'submitted'
        case 'stop':
            return after.status === 0 ? 'confirmed' : 'pending'
        case 'verify':
            return [1, 2].includes(after.status) ? 'verifying' : 'submitted'
        case 'top':
        case 'up':
            return after.queue_position < before.queue_position ? 'confirmed' : 'submitted'
        case 'down':
        case 'bottom':
            return after.queue_position > before.queue_position ? 'confirmed' : 'submitted'
    }
}

export async function confirmTransferAction(rpc, action, targets, options) {
    const outcomes = new Map(targets.map((row) => [row.hash_string, {
        hash: row.hash_string, name: row.name, state: 'submitted', before: row, options,
    }]))

    async function submit(rows) {
        try {
            await runTransferAction(rpc, action, rows, options)
        } catch (error) {
            const state = isUncertainRpcError(error) ? 'pending' : 'failed'
            for (const row of rows) Object.assign(outcomes.get(row.hash_string), {state, detail: redact(error.message)})
        }
    }

    if (!targets.length) return []
    if (action === 'labels' && options.mode !== 'replace') {
        for (const row of targets) await submit([row])
    } else {
        await submit(targets)
    }
    const results = [...outcomes.values()]
    if (action === 'rename') {
        for (const item of results) if (item.state === 'submitted') item.state = 'confirmed'
    }
    if (action === 'announce' && !results.some(({state}) => state === 'pending')) return results
    return readTransferResults(rpc, action, results)
}

export async function readTransferResults(rpc, action, results) {
    const fields = resultFields[action]
    if (!fields) return results
    const outcomes = new Map(results.map((item) => [item.hash, {...item}]))
    let unchecked = [...outcomes.values()].filter(({state}) => ['submitted', 'pending'].includes(state))
    const delays = action === 'location' ? [0, 250, 750, 1500] : [0]
    for (const delay of delays) {
        if (!unchecked.length) break
        if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
        let current
        try {
            const {torrents} = await rpc.call('torrent_get', {
                ids: unchecked.map((item) => item.hash),
                fields: ['hash_string', ...fields],
            })
            current = new Map(torrents.map((row) => [row.hash_string, row]))
        } catch (error) {
            for (const item of unchecked) Object.assign(item, {state: 'pending', detail: redact(error.message)})
            break
        }
        unchecked = unchecked.filter((item) => {
            const after = current.get(item.hash)
            const state = checkResult(action, item.before, after, item.options)
            if (state !== 'submitted' || item.state !== 'pending') {
                item.state = state
                item.detail = state === 'failed' && after.error_string ? redact(after.error_string) : undefined
            }
            return item.state === 'pending'
        })
    }
    return [...outcomes.values()]
}
