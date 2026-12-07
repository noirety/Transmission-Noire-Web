import {redact} from '../api/transmissionRpc.js'
import {bytes, dash, date, duration, ratio, speed} from '../format/format.js'
import {statusName} from './transferLabels.js'

const fields = {
    overview:
        'total_size have_valid have_unchecked desired_available piece_count piece_size peers_connected comment creator torrent_file is_private',
    files: 'files file_stats metadata_percent_complete piece_count piece_size',
    peers: 'peers',
    trackers: 'tracker_stats',
    options:
        'download_limited download_limit upload_limited upload_limit bandwidth_priority peer_limit honors_session_limits seed_ratio_mode seed_ratio_limit seed_idle_mode seed_idle_limit',
}

export function getDetailFields(tab, version) {
    const wanted = fields[tab].split(' ')
    if (version >= 17 && tab === 'overview') wanted.push('availability')
    if (version >= 17 && tab === 'options') wanted.push('group')
    if (version >= 18 && tab === 'options') wanted.push('sequential_download')
    return wanted
}

export function getOverviewItems(row, data, t, lang) {
    const available = data.availability?.reduce((count, piece) => piece === 0 ? count : count + 1, 0)
    return {
        transfer: [
            ['status', t('details.overview.state'), statusName(row.status, t)],
            ['size', t('details.overview.totalAndSelectedSize'), bytes(data.total_size) + ' / ' + bytes(row.size_when_done)],
            ['verified', t('details.overview.verifiedAndUnchecked'), bytes(data.have_valid) + ' / ' + bytes(data.have_unchecked)],
            ['availability', t('details.overview.pieceAvailability'),
                available == null ? bytes(data.desired_available) : available + ' / ' + data.piece_count],
            ['verification', t('details.overview.verification'),
                row.status === 2 && Number.isFinite(row.recheck_progress) ? (row.recheck_progress * 100).toFixed(1) + '%' : dash],
            ['peers', t('details.overview.connectedPeers'), data.peers_connected ?? dash],
            ['traffic', t('details.overview.downloadedAndUploaded'),
                bytes(row.downloaded_ever) + ' / ' + bytes(row.uploaded_ever)],
            ['speed', t('details.overview.rates'), speed(row.rate_download) + ' / ' + speed(row.rate_upload)],
            ['remaining', t('details.overview.remaining'), duration(row.eta)],
            ['ratio', t('common.ratio'), ratio(row.upload_ratio)],
            ['added', t('library.addedDate'), date(row.added_date, lang)],
        ],
        information: [
            [
                ['private', t('details.overview.privateTorrent'), data.is_private ? t('common.yes') : t('common.no')],
                ['creator', t('details.overview.creator'), data.creator || dash],
                ['labels', t('common.labels'), row.labels.join(', ') || dash],
            ],
            [
                ['torrentFile', t('details.overview.torrentMetadataFile'), data.torrent_file || dash],
                ['pieceSize', t('details.overview.pieceSize'), bytes(data.piece_size)],
            ],
            [
                ['tracker', t('common.tracker'), row.sites.join(', ') || dash],
                ['hash', t('common.hash'), row.hash_string],
            ],
            [
                ['location', t('details.overview.location'), row.download_dir || dash],
                ['comment', t('details.overview.comment'), redact(data.comment || dash)],
            ],
        ],
    }
}

export function fileTree(files, stats) {
    const root = {children: [], dirs: new Map()}
    files.forEach((f, i) => {
        const parts = f.name.split('/')
        const priority = stats[i]?.priority
        let parent = root,
            path = ''
        parts.forEach((part, level) => {
            path = path ? path + '/' + part : part
            if (level === parts.length - 1) {
                parent.children.push({
                    key: 'f' + i,
                    title: part,
                    path,
                    indices: [i],
                    length: f.length,
                    done: stats[i]?.bytes_completed ?? f.bytes_completed,
                    priority,
                    isLeaf: true,
                })
                return
            }
            if (!parent.dirs.has(part)) {
                const node = {
                    key: 'd' + path,
                    path,
                    title: part,
                    children: [],
                    dirs: new Map(),
                    indices: [],
                    length: 0,
                    done: 0,
                }
                parent.dirs.set(part, node)
                parent.children.push(node)
            }
            parent = parent.dirs.get(part)
            parent.indices.push(i)
            if (parent.indices.length === 1) parent.priority = priority
            else if (parent.priority !== priority) parent.priority = undefined
            parent.length += f.length
            parent.done += stats[i]?.bytes_completed ?? f.bytes_completed
        })
    })
    return root.children
}

export function estimateFileVerification({files, piece_count, piece_size}, row) {
    if (row.status !== 2 || !files?.length || !piece_count || !piece_size ||
        !Number.isFinite(row.recheck_progress)) return null
    const scannedPieces = Math.min(piece_count, Math.max(0, Math.round(row.recheck_progress * piece_count)))
    const scannedEnd = scannedPieces * piece_size
    const nextEnd = scannedPieces < piece_count ? scannedEnd + piece_size : scannedEnd
    let offset = 0
    return files.map(({length}) => {
        const start = offset
        offset += length
        return {
            scanned: Math.min(length, Math.max(0, scannedEnd - start)),
            next: length > 0 && nextEnd > scannedEnd && start < nextEnd && offset > scannedEnd,
        }
    })
}

export function formatFileVerification(node, files, t) {
    if (!files || !node.length) return null
    let scanned = 0
    let next = false
    for (const i of node.indices) {
        scanned += files[i].scanned
        next ||= files[i].next
    }
    const percent = (Math.floor(scanned / node.length * 1000) / 10) + '%'
    const estimate = t('files.scannedEstimate', {percent})
    return next ? t('files.currentPieceEstimate', {estimate}) : estimate
}
