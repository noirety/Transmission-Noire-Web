import React, {useEffect, useState} from 'react'
import SyncOutlined from '@ant-design/icons/es/icons/SyncOutlined'
import {Button} from 'antd-mobile'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../common/api/transmissionRpc.js'
import styles from './PortStatus.module.css'

const portProtocols = {modern: ['ipv4', 'ipv6'], legacy: ['auto']}

export function PortStatus({generation}) {
    const {t, busy} = useWorkspace()
    const [ports, setPorts] = useState({})
    const [retry, setRetry] = useState(0)
    const protocols = rpc.modern ? portProtocols.modern : portProtocols.legacy
    const testing = protocols.some((protocol) => ports[protocol] === undefined)
    const labels = {
        pending: t('settings.port.testing'),
        open: t('settings.port.open'),
        closed: t('settings.port.closed'),
        unknown: t('settings.port.unavailable'),
    }
    useEffect(() => {
        let active = true
        setPorts({})
        for (const protocol of protocols) {
            rpc.call('port_test', protocol === 'auto' ? {} : {ip_protocol: protocol})
                .then((result) => {
                    const open = result?.port_is_open
                    if (active) setPorts((current) => ({
                        ...current,
                        [protocol]: typeof open === 'boolean' ? open : null
                    }))
                })
                .catch((error) => active && setPorts((current) => ({...current, [protocol]: redact(error.message)})))
        }
        return () => {
            active = false
        }
    }, [protocols, generation, retry])
    return (
        <section className={styles.portTest}>
            <header className={styles.portTestHeader}>
                <h3>{t('settings.port.portTest')}</h3>
                <Button size="small" fill="outline" color="primary" disabled={testing || busy}
                        onClick={() => setRetry((count) => count + 1)}>
                    <SyncOutlined aria-hidden="true"/> {t('settings.port.testAgain')}
                </Button>
            </header>
            <dl className={styles.portTestResults} aria-live="polite">
                {protocols.map((protocol) => {
                    const result = ports[protocol]
                    const status = result === undefined ? 'pending' : result === true ? 'open' : result === false ? 'closed' : 'unknown'
                    return (
                        <div className={styles.portTestResult} key={protocol}>
                            <dt>{protocol === 'auto' ? t('settings.port.port') : protocol === 'ipv4' ? 'IPv4' : 'IPv6'}</dt>
                            <dd>
                                <span className={styles.portTestStatus} data-status={status}>{labels[status]}</span>
                                {typeof result === 'string' && result && <small>{result}</small>}
                            </dd>
                        </div>
                    )
                })}
            </dl>
        </section>
    )
}
