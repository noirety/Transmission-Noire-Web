import {isUncertainRpcError, redact} from '../api/transmissionRpc.js'

export function readFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(reader.error)
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.readAsDataURL(file)
    })
}

export function validLink(s) {
    try {
        const url = new URL(s)
        return (
            ['http:', 'https:'].includes(url.protocol) ||
            (url.protocol === 'magnet:' &&
                url.searchParams.getAll('xt').some((xt) => /^urn:(btih|btmh):/i.test(xt)))
        )
    } catch {
        return false
    }
}

export const isCompleteTorrentAdd = (result) => result?.state === 'added' || result?.state === 'duplicate'

export const needsTorrentLabels = (result) => result?.state === 'labels_failed' || result?.state === 'labels_pending'

async function writeAddedTorrentLabels(rpc, {hash, name, labels}, existingLabels = []) {
    try {
        await rpc.call('torrent_set', {ids: [hash], labels: [...new Set([...existingLabels, ...labels])]})
        return {state: 'added', name}
    } catch (error) {
        return {
            state: isUncertainRpcError(error) ? 'labels_pending' : 'labels_failed',
            hash, name, labels, error: redact(error.message),
        }
    }
}

async function retryAddedTorrentLabels(rpc, previous, t) {
    try {
        const {torrents} = await rpc.call('torrent_get', {ids: [previous.hash], fields: ['labels']})
        const torrent = torrents[0]
        if (!torrent) {
            return {
                ...previous,
                state: 'labels_failed',
                error: t('add.error.torrentRemoved')
            }
        }
        if (!Array.isArray(torrent.labels)) {
            return {...previous, error: t('add.error.readLabels')}
        }
        if (previous.labels.every((label) => torrent.labels.includes(label))) {
            return {state: 'added', name: previous.name}
        }
        return writeAddedTorrentLabels(rpc, previous, torrent.labels)
    } catch (error) {
        return {...previous, error: redact(error.message)}
    }
}

export async function addTorrent(rpc, input, {path, start, priority, version, labels}, t) {
    let result
    try {
        result = await rpc.call('torrent_add', {
            ...input,
            download_dir: path.trim(),
            paused: !start,
            bandwidth_priority: priority,
            ...(version >= 17 && {labels}),
        })
    } catch (error) {
        if (!isUncertainRpcError(error)) throw error
        return {state: 'add_pending', error: redact(error.message)}
    }
    if (result?.torrent_duplicate) return {state: 'duplicate', name: result.torrent_duplicate.name}
    const task = result?.torrent_added
    if (!task) return {state: 'add_pending', error: t('add.error.missingTorrent')}
    if (version === 16 && labels.length) {
        if (!task.hash_string) {
            return {
                state: 'added',
                name: task.name,
                error: t('add.error.missingHash')
            }
        }
        return writeAddedTorrentLabels(rpc, {hash: task.hash_string, name: task.name, labels})
    }
    return {state: 'added', name: task.name}
}

export async function submitTorrentEntry(rpc, {file, link}, options, t, previous) {
    if (needsTorrentLabels(previous)) return retryAddedTorrentLabels(rpc, previous, t)
    try {
        if (file && (!/\.torrent$/i.test(file.name) || !file.size)) {
            return {state: 'failed', error: t('add.error.invalidFile')}
        }
        if (!file && !validLink(link)) {
            return {
                state: 'failed',
                error: t('add.error.invalidLink')
            }
        }
        const input = file ? {metainfo: await readFile(file)} : {filename: link}
        return await addTorrent(rpc, input, options, t)
    } catch (error) {
        return {state: 'failed', error: redact(error.message)}
    }
}
