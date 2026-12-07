export const settingsSchema = {
    torrents: [
        ['download_dir', 'text'],
        ['incomplete_dir_enabled', 'switch'],
        ['incomplete_dir', 'text', 'incomplete_dir_enabled'],
        ['start_added_torrents', 'switch'],
        ['rename_partial_files', 'switch'],
        ['download_queue_enabled', 'switch'],
        ['download_queue_size', 'number', 'download_queue_enabled'],
        ['seed_ratio_limited', 'switch'],
        ['seed_ratio_limit', 'number', 'seed_ratio_limited'],
        ['idle_seeding_limit_enabled', 'switch'],
        ['idle_seeding_limit', 'number', 'idle_seeding_limit_enabled'],
    ],
    peers: [
        ['peer_limit_per_torrent', 'number'],
        ['peer_limit_global', 'number'],
        ['encryption', 'select'],
        ['pex_enabled', 'switch'],
        ['dht_enabled', 'switch'],
        ['lpd_enabled', 'switch'],
        ['blocklist_enabled', 'switch'],
        ['blocklist_url', 'text', 'blocklist_enabled'],
    ],
    network: [
        ['peer_port', 'number'],
        ['peer_port_random_on_start', 'switch'],
        ['port_forwarding_enabled', 'switch'],
        ['utp_enabled', 'switch'],
        ['default_trackers', 'area'],
    ],
}

export const clock = Array.from({length: 96}, (_, i) => [
    i * 15,
    String(Math.floor(i / 4)).padStart(2, '0') + ':' + String((i % 4) * 15).padStart(2, '0'),
])

export const encryptionOptions = (t) => [
    ['preferred', t('settings.encryption.preferred')],
    ['allowed', t('settings.encryption.allowed')],
    ['required', t('settings.encryption.required')],
]

export const speedLimitDays = (t) => [
    [127, t('settings.schedule.everyDay')],
    [62, t('settings.schedule.weekdays')],
    [65, t('settings.schedule.weekends')],
    ...['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map((day, index) => [
        1 << index, t(`settings.schedule.${day}`),
    ]),
]
