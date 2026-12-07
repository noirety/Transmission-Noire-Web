import React, {useEffect, useState} from 'react'
import {Button, Tag} from 'antd-mobile'
import {rpc} from '../../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../../common/api/transmissionRpc.js'
import {dash, date} from '../../../../common/format/format.js'
import {validTrackers} from '../../../../common/transfers/validation.js'
import {DataList} from '../../../components/DataList/DataList.jsx'
import {Field} from '../../../components/Field/Field.jsx'
import {MobilePage} from '../../../components/MobilePage/MobilePage.jsx'
import {NoItems} from '../../../components/NoItems/NoItems.jsx'
import {Notice} from '../../../components/Notice/Notice.jsx'
import {useMobileScreen} from '../../../navigation/MobileNavigation.jsx'
import {Loading} from '../../../components/Loading/Loading.jsx'
import formStyles from '../../../components/FormLayout/FormLayout.module.css'
import styles from './Trackers.module.css'

export function Trackers({row, data}) {
    const {t, lang, version, ready, busy, write} = useWorkspace()
    const [editing, openEditor, closeEditor] = useMobileScreen('trackerEditor')
    const [edit, setEdit] = useState(null)
    const [loadError, setLoadError] = useState('')
    const [retry, setRetry] = useState(0)
    const trackers = [...(data.tracker_stats || [])].sort((a, b) => a.tier - b.tier)
    const states = [t('trackers.status.inactive'), t('trackers.status.waiting'), t('trackers.status.queued'), t('trackers.status.active')]
    useEffect(() => {
        if (!editing) return
        let active = true
        setEdit(null)
        setLoadError('')
        rpc.call('torrent_get', {ids: [row.hash_string], fields: ['tracker_list']})
            .then((result) => {
                if (!active) return
                if (result.torrents[0]) setEdit(result.torrents[0].tracker_list || '')
                else setLoadError(t('common.torrentRemoved'))
            })
            .catch((error) => {
                if (active) setLoadError(redact(error.message))
            })
        return () => {
            active = false
        }
    }, [editing, row.hash_string, retry, t])

    async function save() {
        if (!ready || busy || edit == null || !validTrackers(edit)) return
        if (await write(() => rpc.call('torrent_set', {ids: [row.hash_string], tracker_list: edit}),
            t('trackers.trackersSaved'))) closeEditor()
    }

    return (
        <>
            <div className={`${formStyles.form} ${formStyles.inline}`}>
                <Button fill="outline" disabled={!ready || busy || version < 17} onClick={() => openEditor(true)}>
                    {t('trackers.editTrackers')}
                </Button>
                <Button fill="outline" disabled={!ready || busy || !row.status || !trackers.length}
                        onClick={() => write(() => rpc.call('torrent_reannounce', {ids: [row.hash_string]}), t('trackers.announceRequested'))}>
                    {t('actions.command.reannounce')}
                </Button>
            </div>
            {trackers.map((tracker) => <DataList key={tracker.id}
                                                 title={<h3 className={styles.trackerHeading}>
                                                     <Tag color="primary" fill="outline">Tier {tracker.tier + 1}</Tag>
                                                     <span className={styles.trackerAddress}>{tracker.announce || tracker.host || dash}</span>
                                                 </h3>}
                                                 items={[
                                                     [t('trackers.announceState'), states[tracker.announce_state]],
                                                     [t('trackers.lastAnnounce'), date(tracker.last_announce_time, lang)],
                                                     [t('trackers.nextAnnounce'), date(tracker.next_announce_time, lang)],
                                                     [t('trackers.announceResult'), tracker.last_announce_result && redact(tracker.last_announce_result)],
                                                     [t('trackers.lastScrape'), date(tracker.last_scrape_time, lang)],
                                                     [t('trackers.nextScrape'), date(tracker.next_scrape_time, lang)],
                                                     [t('trackers.scrapeResult'), tracker.last_scrape_result && redact(tracker.last_scrape_result)],
                                                     [t('trackers.seeds'), tracker.seeder_count >= 0 ? tracker.seeder_count : dash],
                                                     [t('trackers.leechers'), tracker.leecher_count >= 0 ? tracker.leecher_count : dash],
                                                     [t('trackers.completed'), tracker.download_count >= 0 ? tracker.download_count : dash],
                                                 ]}/>)}
            {!trackers.length && <NoItems>{t('trackers.noTrackersConfigured')}</NoItems>}
            {editing && <MobilePage busy={busy} title={t('trackers.editTrackers')} close={closeEditor}
                                    footer={<Button block color="primary"
                                                    disabled={!ready || busy || edit == null || !validTrackers(edit)}
                                                    loading={busy} onClick={save}>{t('common.save')}</Button>}>
                <div className={formStyles.form}>
                    {loadError ? <Notice danger>{loadError} <Button size="small" fill="none"
                                                                    onClick={() => setRetry(retry + 1)}>{t('common.retry')}</Button></Notice>
                        : edit == null ? <Loading>{t('common.loading')}</Loading>
                            : <Field type="area"
                                     label={t('trackers.urlInput')}
                                     value={edit} onChange={setEdit} disabled={busy}/>}
                </div>
            </MobilePage>}
        </>
    )
}
