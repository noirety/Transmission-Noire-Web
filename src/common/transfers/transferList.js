import {unique} from '../collections.js'
import {isActive, statusGroup, transferProgress} from './transferStatus.js'
import {host} from './trackers.js'

export function prepare({tracker_stats: stats = [], ...row}) {
    function max(key) {
        const values = stats.map((t) => t[key]).filter((n) => typeof n === 'number' && n >= 0)
        return values.length ? Math.max(...values) : null
    }

    return {
        ...row,
        labels: row.labels || [],
        sites: unique(stats.map((t) => host(t.host || t.announce || '')).filter(Boolean)),
        lastAnnounceTime: max('last_announce_time'),
        seeds: max('seeder_count'),
        leeches: max('leecher_count'),
    }
}

export function updateTorrentRows(rows, list, incremental) {
    if (!incremental) return list.torrents.map(prepare)
    if (!list.torrents.length && !list.removed.length) return rows
    const byId = new Map(rows.map((row) => [row.id, row]))
    for (const id of list.removed) byId.delete(id)
    for (const row of list.torrents) byId.set(row.id, prepare(row))
    return [...byId.values()]
}

export const emptyFilter = {status: 'all', labels: [], sites: [], search: ''}

export const statuses = ['all', 'active', 'download', 'seed', 'queue', 'check', 'pause', 'error']

export function filterRows(rows, filter) {
    const counts = {status: new Map(), labels: new Map(), sites: new Map()}
    const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1)
    const words = filter.search.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const shown = []
    for (const row of rows) {
        if (!words.every((word) => row.name.toLowerCase().includes(word))) continue
        const groups = ['all', statusGroup(row)]
        if (isActive(row)) groups.push('active')
        if (row.error) groups.push('error')
        const labels = row.labels.length ? row.labels : [null]
        const sites = row.sites.length ? row.sites : [null]
        const statusOK = groups.includes(filter.status)
        const labelOK = !filter.labels.length || filter.labels.some((l) => labels.includes(l))
        const siteOK = !filter.sites.length || filter.sites.some((s) => sites.includes(s))
        if (labelOK && siteOK) groups.forEach((g) => bump(counts.status, g))
        if (statusOK && siteOK) {
            bump(counts.labels, undefined)
            labels.forEach((l) => bump(counts.labels, l))
        }
        if (statusOK && labelOK) {
            bump(counts.sites, undefined)
            sites.forEach((s) => bump(counts.sites, s))
        }
        if (statusOK && labelOK && siteOK) shown.push(row)
    }
    return {shown, counts}
}

const collator = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'})

export function sorted(rows, {key, desc}) {
    const value = (r) => {
        if (key === 'percent_done') return transferProgress(r)
        if (key === 'eta' && (r.eta < 0 || r.percent_done >= 1)) return null
        if (key === 'upload_ratio' && r.upload_ratio < 0) return r.upload_ratio === -2 ? Infinity : null
        if (key === 'added_date' && !r.added_date) return null
        return r[key]
    }
    return [...rows].sort((a, b) => {
        const x = value(a),
            y = value(b)
        if (x == null || y == null) return x == null && y == null ? a.id - b.id : x == null ? 1 : -1
        const diff = typeof x === 'string' ? collator.compare(x, y) : x === y ? 0 : x > y ? 1 : -1
        return (desc ? -diff : diff) || a.id - b.id
    })
}
