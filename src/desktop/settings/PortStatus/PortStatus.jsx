import React, {useEffect, useState} from 'react'
import {Button, Space, Tag} from 'antd'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../common/api/transmissionRpc.js'
import preferenceStyles from '../Preferences/Preferences.module.css'

export function PortStatus({generation}) {
    const {t} = useWorkspace(),
        [ports, setPorts] = useState({}),
        [retry, setRetry] = useState(0)
    const protocols = rpc.modern ? ['ipv4', 'ipv6'] : ['auto']
    useEffect(() => {
        let active = true
        setPorts({})
        for (const protocol of protocols)
            rpc
                .call('port_test', protocol === 'auto' ? {} : {ip_protocol: protocol})
                .then((res) => {
                    const open = res?.port_is_open
                    if (active) setPorts((old) => ({...old, [protocol]: typeof open === 'boolean' ? open : null}))
                })
                .catch((e) => {
                    if (active) setPorts((old) => ({...old, [protocol]: redact(e.message)}))
                })
        return () => {
            active = false
        }
    }, [generation, retry])
    return (
        <div className={preferenceStyles.diagnostic}>
            <Space wrap>
                {protocols.map((p) => {
                    const result = ports[p]
                    return (
                        <span key={p}>
              {p === 'auto' ? t('端口', 'Port') : p.toUpperCase()} ·{' '}
                            {typeof result === 'boolean' ? (
                                <Tag color={result ? 'success' : 'error'}>
                                    {result ? t('开放', 'Open') : t('未开放', 'Closed')}
                                </Tag>
                            ) : result === undefined ? (
                                t('检测中', 'Testing…')
                            ) : (
                                result || t('无法确认端口状态', 'Port status unavailable')
                            )}
            </span>
                    )
                })}
                <Button size="small" onClick={() => setRetry((v) => v + 1)}>
                    {t('重新检测', 'Test again')}
                </Button>
            </Space>
        </div>
    )
}
