import {redact} from '../api/transmissionRpc.js'
import {isCompleteTorrentAdd, needsTorrentLabels, submitTorrentEntry} from './addTorrent.js'

export function getTorrentLinkEntries(text) {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const entries = [...new Set(lines)].map((link) => ({key: 'link:' + link, name: redact(link), link}))
    return {entries, hasDuplicates: entries.length < lines.length}
}

export function getTorrentFileEntry(file) {
    const key = 'file:' + file.name + '|' + file.size + '|' + file.lastModified
    return {key, name: file.name, file}
}

export function planTorrentAddBatch(entries, results, path) {
    const pending = entries.filter(({key}) => !isCompleteTorrentAdd(results[key]))
    const labelsOnly = pending.length > 0 && pending.every(({key}) => needsTorrentLabels(results[key]))
    return {pending, labelsOnly, canSubmit: pending.length > 0 && (labelsOnly || !!path.trim())}
}

export async function submitTorrentBatch(rpc, pending, options, t, results, onResult) {
    for (const entry of pending) {
        const previous = results[entry.key]
        onResult(entry.key, {state: 'sending', name: previous?.name})
        onResult(entry.key, await submitTorrentEntry(rpc, entry, options, t, previous))
    }
}
