export function groupNames(t) {
    return {
        all: t('library.status.allTransfers'),
        active: t('library.status.active'),
        download: t('library.status.downloading'),
        seed: t('library.status.seeding'),
        queue: t('library.status.queued'),
        check: t('library.status.verifying'),
        pause: t('library.status.paused'),
        error: t('library.status.warningsErrors'),
    }
}

export function statusName(s, t) {
    return (
        [
            t('library.status.paused'),
            t('library.status.verifyQueued'),
            t('library.status.verifying'),
            t('library.status.downloadQueued'),
            t('library.status.downloading'),
            t('library.status.seedQueued'),
            t('library.status.seeding'),
        ][s] || '—'
    )
}

export const priorities = (t) => [
    [-1, t('common.priority.low')],
    [0, t('common.priority.normal')],
    [1, t('common.priority.high')],
]
