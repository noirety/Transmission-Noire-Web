import React, {useCallback, useEffect, useRef, useState} from 'react'
import {Button, ProgressBar, Tabs, Tag} from 'antd-mobile'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../common/api/transmissionRpc.js'
import {bytes} from '../../../common/format/format.js'
import {isVerification, transferProgress} from '../../../common/transfers/transferStatus.js'
import {getDetailFields} from '../../../common/transfers/transferDetails.js'
import {statusName} from '../../../common/transfers/transferLabels.js'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import {NoItems} from '../../components/NoItems/NoItems.jsx'
import {Notice} from '../../components/Notice/Notice.jsx'
import {useMobileScreen} from '../../navigation/MobileNavigation.jsx'
import {Overview} from './Overview/Overview.jsx'
import {Files} from './Files/Files.jsx'
import {Peers} from './Peers/Peers.jsx'
import {Trackers} from './Trackers/Trackers.jsx'
import {Options} from './Options/Options.jsx'
import {Loading} from '../../components/Loading/Loading.jsx'
import styles from './MobileDetails.module.css'

const detailTabs = ['overview', 'files', 'peers', 'trackers', 'options']

function DetailContent({row, tab}) {
    const [fileAction] = useMobileScreen('fileAction')
    const {t, version, revision} = useWorkspace()
    const [details, setDetails] = useState({})
    const [retry, setRetry] = useState(0)
    const [folder, setFolder] = useState(() => fileAction?.folder ?? '')
    const initial = useRef({tab, revision}).current
    const pending = useRef(new Map()).current
    const hash = row.hash_string
    const {data, issue} = details[tab] ?? {}

    const requestDetails = useCallback((tabs, revision) => {
        const requestKey = (key) => version + ':' + revision + ':' + key
        const needed = tabs.filter((key) => !pending.has(requestKey(key)))
        if (needed.length) {
            const fields = [...new Set(needed.flatMap((key) => getDetailFields(key, version)))]
            const request = rpc.call('torrent_get', {ids: [hash], fields})
                .then((result) => result.torrents[0] ?? null)
                .finally(() => needed.forEach((key) => pending.delete(requestKey(key))))
            needed.forEach((key) => pending.set(requestKey(key), request))
        }
        return tabs.map((key) => pending.get(requestKey(key)))
    }, [hash, pending, version])

    useEffect(() => {
        let active = true
        let timer

        async function read() {
            try {
                const [request] = requestDetails([tab], revision)
                const data = await request
                if (active) {
                    const issue = data ? '' : t('common.torrentRemoved')
                    setDetails((current) => ({...current, [tab]: {data, issue}}))
                }
            } catch (error) {
                if (active) setDetails((current) => ({
                    ...current, [tab]: {data: current[tab]?.data, issue: redact(error.message)},
                }))
            }
            if (active) timer = setTimeout(read, document.hidden ? 60000 : 5000)
        }

        read()
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [tab, requestDetails, revision, retry, t])

    useEffect(() => {
        let active = true

        function preload(tabs) {
            const keys = tabs.filter((key) => key !== initial.tab)
            const requests = requestDetails(keys, initial.revision)
            keys.forEach((key, index) => {
                requests[index].then((data) => {
                    if (active && data) {
                        setDetails((current) => current[key]?.data || current[key]?.issue
                            ? current : {...current, [key]: {data}})
                    }
                }).catch(() => {
                })
            })
        }

        const timer = setTimeout(() => {
            // Large file lists load independently of the other tabs.
            preload(detailTabs.filter((key) => key !== 'files'))
            preload(['files'])
        }, 150)
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [initial, requestDetails])

    return (
        <div className={styles.detailContent} key={tab}>
            {issue && <Notice danger>{issue} <Button size="small" fill="none"
                                                     onClick={() => setRetry((count) => count + 1)}>{t('common.retry')}</Button></Notice>}
            {!data ? !issue && <Loading>{t('common.loading')}</Loading>
                : tab === 'overview' ? <Overview {...{row, data}} />
                    : tab === 'files' ? <Files {...{row, data, folder, setFolder}} />
                        : tab === 'peers' ? <Peers peers={data.peers}/>
                            : tab === 'trackers' ? <Trackers {...{row, data}} />
                                : <Options {...{row, data}} />}
        </div>
    )
}

export default function MobileDetails({row, close, openActions}) {
    const {t, ready, busy, time} = useWorkspace()
    const [fileAction] = useMobileScreen('fileAction')
    const [trackerEditor] = useMobileScreen('trackerEditor')
    const [selectedTab, setTab] = useState(() => fileAction ? 'files' : trackerEditor ? 'trackers' : 'overview')
    const tab = fileAction ? 'files' : trackerEditor ? 'trackers' : selectedTab
    const progress = row ? transferProgress(row) : 0
    return (
        <MobilePage title={t('details.torrentDetails')} close={close} className={styles.detailPage}>
            {row ? <>
                <header className={styles.detailHeader}>
                    <h2>{row.name}</h2>
                    <div><Tag>{statusName(row.status, t)}</Tag> <span>{bytes(row.size_when_done)}</span>
                        <Button fill="outline" size="small" disabled={!ready || busy}
                                onClick={openActions}>{t('actions.title')}</Button>
                    </div>
                    <div
                        role="progressbar"
                        aria-valuenow={progress}
                        aria-label={isVerification(row) ? t('common.verificationProgress') : t('common.progress')}
                    >
                        <ProgressBar percent={progress} text/>
                    </div>
                </header>
                <Tabs activeKey={tab} onChange={setTab}>
                    {detailTabs.map((key) => <Tabs.Tab key={key} title={t(`details.tabs.${key}`)}/>)}
                </Tabs>
                <DetailContent key={row.hash_string} {...{row, tab}} />
            </> : time ? <NoItems>{t('common.torrentRemoved')}</NoItems>
                : <Loading>{t('details.waitingForServerData')}</Loading>}
        </MobilePage>
    )
}
