import React, {lazy, useEffect, useId, useMemo, useRef, useState} from 'react'
import {Button, List, Tabs, Tag} from 'antd-mobile'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {unique} from '../../../common/collections.js'
import {isCompleteTorrentAdd} from '../../../common/transfers/addTorrent.js'
import {getTorrentFileEntry, getTorrentLinkEntries} from '../../../common/transfers/torrentAddBatch.js'
import {useTorrentAddBatch} from '../../../common/transfers/useTorrentAddBatch.js'
import {useTorrentAddPath} from '../../../common/transfers/useTorrentAddPath.js'
import {priorities} from '../../../common/transfers/transferLabels.js'
import {Field} from '../../components/Field/Field.jsx'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import {PathField} from '../../components/PathField/PathField.jsx'
import {useMobileScreen} from '../../navigation/MobileNavigation.jsx'
import LazyRegion from '../../../common/components/LazyRegion/LazyRegion.jsx'
import {Loading} from '../../components/Loading/Loading.jsx'
import formStyles from '../../components/FormLayout/FormLayout.module.css'
import listStyles from '../../components/DataList/DataList.module.css'
import styles from './MobileAdd.module.css'

const Presets = lazy(() => import('../../settings/Presets/Presets.jsx'))

export default function MobileAdd({close, initialLink = ''}) {
    const {t, session, version} = useWorkspace()
    const [mode, setMode] = useState('link')
    const [links, setLinks] = useState(initialLink)
    const [files, setFiles] = useState([])
    const [path, setPath] = useTorrentAddPath(session.download_dir || '')
    const [start, setStart] = useState(!!session.start_added_torrents)
    const [priority, setPriority] = useState(0)
    const [labelText, setLabelText] = useState('')
    const [presets, showPresets, closePresets] = useMobileScreen('addPresets')
    const [resultScreen, showResults, closeResults] = useMobileScreen('addResults')
    const [submittedEntries, setSubmittedEntries] = useState(null)
    const fileInput = useId()
    const chooseFiles = useRef(null)
    const linkEntries = useMemo(() => getTorrentLinkEntries(links).entries, [links])
    const entries = mode === 'file' ? files : linkEntries
    const labels = unique(labelText.split(/\r?\n/).map((label) => label.trim()).filter(Boolean))
    const {results, labelsOnly, canSubmit, working, submit, clearResults} = useTorrentAddBatch(entries, {
        path,
        start,
        priority,
        labels
    })

    useEffect(() => {
        // Browser history can restore the screen without the in-memory batch.
        if (resultScreen && !submittedEntries) closeResults()
        if (!resultScreen && submittedEntries) setSubmittedEntries(null)
    }, [resultScreen, submittedEntries, closeResults])

    function submitAndShowResults() {
        if (!canSubmit) return
        setSubmittedEntries(entries)
        showResults(true)
        void submit()
    }

    function clearFiles() {
        clearResults(files.map(({key}) => key))
        setFiles([])
        chooseFiles.current?.nativeElement?.focus()
    }

    if (resultScreen && submittedEntries) {
        const stateNames = {
            waiting: [t('add.status.pending'), 'default'],
            sending: [t('add.status.sending'), 'primary'],
            added: [t('add.status.added'), 'success'],
            duplicate: [t('add.status.duplicate'), 'success'],
            failed: [t('add.status.failed'), 'danger'],
            add_pending: [t('add.status.unconfirmed'), 'warning'],
            labels_failed: [t('add.status.labelsFailed'), 'warning'],
            labels_pending: [t('add.status.labelsUnconfirmed'), 'warning'],
        }
        const retryable = submittedEntries.some(({key}) => !isCompleteTorrentAdd(results[key]))
        return (
            <MobilePage key="results" title={t('add.addResults')} close={closeResults} busy={working}
                        footer={!working && retryable ? (
                            <Button block color="primary" disabled={!canSubmit} onClick={submit}>
                                {labelsOnly ? t('add.retrySavingLabels') : t('add.retryIncomplete')}
                            </Button>
                        ) : null}>
                <List mode="card" className={listStyles.dataList}>
                    {submittedEntries.map((item) => {
                        const result = results[item.key]
                        const [state, color] = stateNames[result?.state || 'waiting']
                        return <List.Item key={item.key} description={result?.error}
                                          extra={<Tag color={color}>{state}</Tag>}>
                            {result?.name || item.name}
                        </List.Item>
                    })}
                </List>
            </MobilePage>
        )
    }

    return (
        <>
            <MobilePage key="form" title={t('add.addTorrents')} close={close} busy={working}
                        footer={<Button block color="primary" disabled={!canSubmit} loading={working}
                                        onClick={submitAndShowResults}>
                            {labelsOnly ? t('add.retrySavingLabels') : t('add.addTransfers')}
                        </Button>}>
                <Tabs activeKey={mode} onChange={(next) => !working && setMode(next)}>
                    <Tabs.Tab title={t('add.magnetUrl')} key="link"/>
                    <Tabs.Tab title={t('add.torrentFiles')} key="file"/>
                </Tabs>
                <div className={formStyles.form}>
                    <div className={styles.panels}>
                        <div className={styles.panel} aria-hidden={mode !== 'link'}>
                            <Field type="area"
                                   label={t('add.linkInput')}
                                   value={links} onChange={setLinks} disabled={working}/>
                        </div>
                        <div className={`${styles.panel} ${styles.filePanel}`} aria-hidden={mode !== 'file'}>
                            <Button ref={chooseFiles} block color="primary" fill="outline" disabled={working}
                                    onClick={() => document.getElementById(fileInput)?.click()}>
                                {t('add.chooseFiles')}
                            </Button>
                            <input id={fileInput} type="file" accept=".torrent,application/x-bittorrent" multiple hidden
                                   disabled={working}
                                   onChange={(e) => {
                                       const next = Array.from(e.target.files, getTorrentFileEntry)
                                       setFiles((current) => [...new Map([...current, ...next].map((item) => [item.key, item])).values()])
                                       e.target.value = ''
                                   }}/>
                            {files.length ? (
                                <div className={styles.fileSummary}>
                                    <span role="status">{t('add.selectedFiles', {count: files.length})}</span>
                                    <Button fill="none" size="small" disabled={working} onClick={clearFiles}>
                                        {t('add.clearAllFiles')}
                                    </Button>
                                </div>
                            ) : null}
                        </div>
                    </div>
                    <PathField value={path} change={setPath} disabled={working} openPresets={() => showPresets(true)}/>
                    <Field label={t('add.startAfterAdding')} type="switch" value={start} onChange={setStart}
                           disabled={working}/>
                    <Field label={t('common.bandwidthPriority')} type="dropdown" options={priorities(t)}
                           value={priority} onChange={setPriority} disabled={working}/>
                    {version >= 16 && <Field label={t('common.labelsOnePerLine')} type="area" rows={1}
                                             value={labelText} onChange={setLabelText} disabled={working}/>}
                </div>
            </MobilePage>
            {presets &&
                <LazyRegion floating onClose={closePresets} loading={<Loading>{t('common.loading')}</Loading>}>
                    <Presets close={closePresets}/>
                </LazyRegion>}
        </>
    )
}
