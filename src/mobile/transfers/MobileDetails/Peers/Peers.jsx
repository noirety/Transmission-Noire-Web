import React, {useState} from 'react'
import {Button, List, Space} from 'antd-mobile'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {dash, speed} from '../../../../common/format/format.js'
import {NoItems} from '../../../components/NoItems/NoItems.jsx'
import listStyles from '../../../components/DataList/DataList.module.css'

export function Peers({peers = []}) {
    const {t} = useWorkspace()
    const [limit, setLimit] = useState(40)
    return peers.length ? <>
        <List mode="card" className={listStyles.dataList}>
            {peers.slice(0, limit).map((peer) => <List.Item key={peer.address + '|' + peer.port}
                                                            description={<>
                                                                <div>{peer.client_name || dash} · {Math.round(peer.progress * 100)}%
                                                                    · {peer.flag_str || dash}</div>
                                                                <Space wrap>
                                                                    <span>↓ {speed(peer.rate_to_client)}</span>
                                                                    <span>↑ {speed(peer.rate_to_peer)}</span>
                                                                    <span>{peer.is_encrypted ? t('peers.encrypted') : t('peers.unencrypted')}</span>
                                                                </Space>
                                                            </>}>{peer.address}:{peer.port}</List.Item>)}
        </List>
        {peers.length > limit && <div><Button fill="outline" block onClick={() => setLimit(limit + 40)}>
            {t('common.showMore')}
        </Button></div>}
    </> : <NoItems>{t('peers.noConnectedPeers')}</NoItems>
}
