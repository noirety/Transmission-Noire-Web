export function host(s) {
    try {
        return new URL(s.includes('://') ? s : 'http://' + s).hostname.toLowerCase().replace(/\.$/, '')
    } catch {
        return ''
    }
}

const isHdtime = (tracker) => host(tracker.host || tracker.announce || '') === 'tracker.hdtime.org'
const isOok = (result) => result?.trim().toLowerCase() === 'ook'

export function normalizeTrackerResults(torrent) {
    const trackers = torrent.tracker_stats
    if (!trackers?.length) return

    // Transmission can report the tracker warning separately from a successful announce.
    if ((torrent.error === 1 || torrent.error === 2) && isOok(torrent.error_string)) {
        const sources = trackers.filter((tracker) => isOok(tracker.last_announce_result))
        if ((sources.length ? sources : trackers).every(isHdtime)) {
            torrent.error = 0
            torrent.error_string = ''
        }
    }

    for (const tracker of trackers) {
        if (isOok(tracker.last_announce_result) && isHdtime(tracker)) {
            tracker.last_announce_result = 'Success'
            tracker.last_announce_succeeded = true
        }
    }
}
