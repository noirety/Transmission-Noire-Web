import React from 'react'
import {Table} from 'antd'
import {Dialog} from '../../components/Dialog/Dialog.jsx'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {bytes, dash, duration, ratio} from '../../../common/format/format.js'

export default function Statistics({close}) {
    const {t, stats} = useWorkspace()
    const values = [
        [t('上传量', 'Uploaded'), (s) => bytes(s.uploaded_bytes)],
        [t('下载量', 'Downloaded'), (s) => bytes(s.downloaded_bytes)],
        [
            t('分享率', 'Ratio'),
            (s) =>
                s.downloaded_bytes ? ratio(s.uploaded_bytes / s.downloaded_bytes) : s.uploaded_bytes ? '∞' : dash,
        ],
        [t('运行时长', 'Active time'), (s) => duration(s.seconds_active)],
        [t('添加文件数', 'Files added'), (s) => s.files_added ?? dash],
        [t('会话次数', 'Sessions'), (s) => s.session_count ?? dash],
    ]
    return (
        <Dialog open title={t('服务器统计', 'Server statistics')} onCancel={close} footer={null}>
            <Table
                size="small"
                pagination={false}
                rowKey="label"
                columns={[
                    {title: t('指标', 'Metric'), dataIndex: 'label'},
                    {title: t('本次会话', 'Current session'), dataIndex: 'current'},
                    {title: t('历史累计', 'Lifetime'), dataIndex: 'all'},
                ]}
                dataSource={values.map(([label, fmt]) => ({
                    label,
                    current: fmt(stats.current_stats || {}),
                    all: fmt(stats.cumulative_stats || {}),
                }))}
            />
        </Dialog>
    )
}
