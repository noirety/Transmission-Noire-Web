export const maxUploadLimit = 2147483647

export function actionLabels(t) {
    return {
        start: t('actions.command.resume'),
        now: t('actions.command.resumeNow'),
        stop: t('actions.command.pause'),
        queue: t('actions.command.adjustQueue'),
        top: t('actions.command.moveToTop'),
        up: t('actions.command.moveUp'),
        down: t('actions.command.moveDown'),
        bottom: t('actions.command.moveToBottom'),
        remove: t('actions.command.removeFromList'),
        delete: t('actions.command.deleteDataAndRemove'),
        verify: t('actions.command.verifyLocalData'),
        location: t('actions.command.setLocation'),
        rename: t('common.rename'),
        labels: t('actions.command.editLabels'),
        uploadLimit: t('actions.command.limitUploadSpeed'),
        announce: t('actions.command.reannounce'),
        all: t('library.selectAll'),
        none: t('library.clearSelection'),
    }
}

export function eligible(key, row) {
    if (key === 'start') return row.status === 0
    if (key === 'now') return [0, 3, 5].includes(row.status)
    if (key === 'stop') return row.status !== 0
    if (key === 'announce') return !!row.status && !!row.sites.length
    if (key === 'verify') return ![1, 2].includes(row.status)
    return true
}

export function showTransferMenuAction(key, rows) {
    return !['start', 'now', 'stop'].includes(key) || rows.some((row) => eligible(key, row))
}

export function requiresTransferActionInput(action) {
    return ['location', 'rename', 'labels', 'uploadLimit'].includes(action)
}

export const simpleMethods = {
    start: 'torrent_start',
    now: 'torrent_start_now',
    stop: 'torrent_stop',
    verify: 'torrent_verify',
    announce: 'torrent_reannounce',
    top: 'queue_move_top',
    up: 'queue_move_up',
    down: 'queue_move_down',
    bottom: 'queue_move_bottom',
}

export async function runTransferAction(rpc, action, rows, {
    value = '',
    move = true,
    uploadLimit,
    labels = [],
    mode
} = {}) {
    const ids = rows.map((row) => row.hash_string)
    if (action === 'delete' || action === 'remove')
        return rpc.call('torrent_remove', {ids, delete_local_data: action === 'delete'})
    if (action === 'location') return rpc.call('torrent_set_location', {ids, location: value.trim(), move})
    if (action === 'rename')
        return rpc.call('torrent_rename_path', {ids, path: rows[0].name, name: value.trim()})
    if (action === 'uploadLimit')
        return rpc.call('torrent_set', {ids, upload_limited: true, upload_limit: uploadLimit})
    if (action !== 'labels') return rpc.call(simpleMethods[action], {ids})
    if (mode === 'replace') return rpc.call('torrent_set', {ids, labels})
    for (const row of rows) {
        const next = mode === 'add' ? [...new Set([...row.labels, ...labels])] : row.labels.filter((label) => !labels.includes(label))
        await rpc.call('torrent_set', {ids: [row.hash_string], labels: next})
    }
}
