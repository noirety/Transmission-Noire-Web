import React from 'react'
import {Table} from 'antd'
import {useWorkspace} from '../../../../../common/workspace/WorkspaceContext.jsx'
import {speed} from '../../../../../common/format/format.js'

export function PeerPanel({peers}) {
    const {t} = useWorkspace()
    const columns = [
        ['address', t('地址', 'Address'), undefined, (_, p) => p.address + ':' + p.port],
        ['client_name', t('客户端', 'Client')],
        ['progress', t('进度', 'Progress'), '10%', (v) => Math.round(v * 100) + '%'],
        ['rate_to_client', t('下载', 'Download'), '12%', speed],
        ['rate_to_peer', t('上传', 'Upload'), '12%', speed],
        ['flag_str', t('标记', 'Flags'), '8%'],
        ['is_encrypted', t('加密', 'Encrypted'), '12%', (v) => (v ? t('是', 'Yes') : t('否', 'No'))],
    ].map(([dataIndex, title, width, render]) => ({dataIndex, title, width, render, ellipsis: true}))
    return (
        <Table
            size="small"
            pagination={false}
            tableLayout="fixed"
            rowKey={(p) => p.address + '|' + p.port}
            columns={columns}
            dataSource={peers}
        />
    )
}
