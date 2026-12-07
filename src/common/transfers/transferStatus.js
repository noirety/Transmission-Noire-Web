export const isVerification = (row) => row.status === 1 || row.status === 2

export function transferProgress(row) {
    if (row.status === 1) return 0
    const fraction = row.status === 2 ? row.recheck_progress : row.percent_done
    return Math.round((fraction ?? 0) * 1000) / 10
}

export function statusGroup(row) {
    return ['pause', 'check', 'check', 'queue', 'download', 'queue', 'seed'][row.status]
}

export function isActive(row) {
    return (
        row.peers_getting_from_us > 0 ||
        row.peers_sending_to_us > 0 ||
        row.webseeds_sending_to_us > 0 ||
        row.status === 2
    )
}
