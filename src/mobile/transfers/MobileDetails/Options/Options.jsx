import React, {useState} from 'react'
import {Button} from 'antd-mobile'
import {rpc} from '../../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {priorities} from '../../../../common/transfers/transferLabels.js'
import {Field} from '../../../components/Field/Field.jsx'
import formStyles from '../../../components/FormLayout/FormLayout.module.css'

export function Options({row, data}) {
    const {t, ready, busy, write} = useWorkspace()
    const [patch, setPatch] = useState({})
    const current = {...data, ...patch}
    const modes = [[0, t('details.options.useGlobal')], [1, t('details.options.perTorrentLimit')], [2, t('details.options.unlimited')]]
    const groups = [
        [t('details.options.speedAndBandwidth'), [
            ['download_limited', t('details.options.limitDownloadSpeed'), 'switch'],
            ['download_limit', t('details.options.downloadLimitKbps'), 'number', !current.download_limited],
            ['upload_limited', t('actions.command.limitUploadSpeed'), 'switch'],
            ['upload_limit', t('details.options.uploadLimitKbps'), 'number', !current.upload_limited],
            ['honors_session_limits', t('details.options.honorSessionLimits'), 'switch'],
            ['bandwidth_priority', t('common.bandwidthPriority'), 'select', false, priorities(t)],
            ['group', t('details.options.bandwidthGroup'), 'text'],
        ]],
        [t('details.options.seedingRules'), [
            ['seed_ratio_mode', t('details.options.ratioRule'), 'select', false, modes],
            ['seed_ratio_limit', t('details.options.ratioTarget'), 'number', current.seed_ratio_mode !== 1, undefined, 0.01],
            ['seed_idle_mode', t('details.options.idleRule'), 'select', false, modes],
            ['seed_idle_limit', t('details.options.idleMinutes'), 'number', current.seed_idle_mode !== 1],
        ]],
        [t('details.options.connectionsAndDownload'), [
            ['peer_limit', t('details.options.peerLimit'), 'number'],
            ['sequential_download', t('details.options.sequentialDownload'), 'switch'],
        ]],
    ]
    const changed = Object.fromEntries(Object.entries(patch).filter(([key, value]) => value !== data[key]))
    const valid = ready && !busy && Object.keys(changed).length > 0 &&
        Object.entries(changed).every(([key, value]) => {
            if (value == null) return false
            if (typeof value !== 'number') return true
            if (key === 'bandwidth_priority') return [-1, 0, 1].includes(value)
            return Number.isFinite(value) && value >= 0 && (key === 'seed_ratio_limit' || Number.isInteger(value))
        })

    async function save() {
        if (valid && await write(() => rpc.call('torrent_set', {ids: [row.hash_string], ...changed}), t('details.options.optionsSaved')))
            setPatch({})
    }

    return (
        <div className={formStyles.form}>
            {groups.map(([title, fields]) => {
                const available = fields.filter(([key]) => key in data)
                return available.length > 0 && <section key={title} className={formStyles.stack}>
                    <h3>{title}</h3>
                    {available.map(([key, label, type, disabled, options, step]) => <Field key={key}
                                                                                           {...{
                                                                                               label,
                                                                                               type,
                                                                                               options,
                                                                                               step
                                                                                           }}
                                                                                           disabled={busy || disabled}
                                                                                           value={current[key]}
                                                                                           onChange={(value) => setPatch((previous) => ({
                                                                                               ...previous,
                                                                                               [key]: value
                                                                                           }))}/>)}
                </section>
            })}
            <Button block color="primary" disabled={!valid} loading={busy}
                    onClick={save}>{t('details.options.saveOptions')}</Button>
        </div>
    )
}
