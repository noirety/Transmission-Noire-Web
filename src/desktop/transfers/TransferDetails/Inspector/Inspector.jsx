import React, {useEffect, useState} from 'react'
import {Alert, Button, Spin} from 'antd'
import {ReloadOutlined} from '@ant-design/icons'
import {rpc} from '../../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../../common/api/transmissionRpc.js'
import {getDetailFields} from '../../../../common/transfers/transferDetails.js'
import {Overview} from './Overview/Overview.jsx'
import {FilePanel} from './FilePanel/FilePanel.jsx'
import {PeerPanel} from './PeerPanel/PeerPanel.jsx'
import {TrackerPanel} from './TrackerPanel/TrackerPanel.jsx'
import {Options} from './Options/Options.jsx'
import styles from './Inspector.module.css'

export default function Inspector({row, tab, expanded}) {
    const {t, version, revision} = useWorkspace(),
        [snap, setSnap] = useState(null),
        [err, setErr] = useState(''),
        [nonce, setNonce] = useState(0)
    useEffect(() => {
        if (!expanded) return
        let active = true,
            timer
        const wanted = getDetailFields(tab, version)

        async function read() {
            try {
                const r = await rpc.call('torrent_get', {ids: [row.hash_string], fields: wanted})
                if (active) {
                    setSnap({tab, data: r.torrents[0]})
                    setErr('')
                }
            } catch (e) {
                if (active) setErr(redact(e.message))
            }
            if (active) timer = setTimeout(read, document.hidden ? 60000 : 5000)
        }

        read()
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [row.hash_string, version, tab, revision, nonce, expanded])
    const d = snap?.tab === tab && snap.data
    return (
        <section className={styles.inspector}>
            <div className={styles.detailBody}>
                {err && (
                    <Alert
                        type="warning"
                        message={err}
                        action={
                            <Button size="small" icon={<ReloadOutlined/>} onClick={() => setNonce((n) => n + 1)}>
                                {t('重试', 'Retry')}
                            </Button>
                        }
                    />
                )}
                {!d ? (
                    !err && <Spin/>
                ) : tab === 'overview' ? (
                    <Overview r={row} d={d}/>
                ) : tab === 'files' ? (
                    <FilePanel r={row} d={d}/>
                ) : tab === 'peers' ? (
                    <PeerPanel peers={d.peers}/>
                ) : tab === 'trackers' ? (
                    <TrackerPanel r={row} d={d}/>
                ) : (
                    <Options r={row} d={d}/>
                )}
            </div>
        </section>
    )
}
