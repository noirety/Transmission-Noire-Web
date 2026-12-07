import React from 'react'
import {Card, Tag} from 'antd-mobile'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../../common/api/transmissionRpc.js'
import {getOverviewItems} from '../../../../common/transfers/transferDetails.js'
import {Notice} from '../../../components/Notice/Notice.jsx'
import styles from './Overview.module.css'

const compactItems = new Set(['private', 'creator', 'labels'])
const wideItems = new Set(['added', 'torrentFile', 'hash'])

function OverviewSection({title, items}) {
    return (
        <Card title={<h3>{title}</h3>} className={styles.section} headerClassName={styles.header}>
            <dl className={styles.items}>
                {items.map(([key, label, value]) => (
                    <div key={key} className={wideItems.has(key) ? styles.wide : compactItems.has(key) ? styles.compact : undefined}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
        </Card>
    )
}

export function Overview({row, data}) {
    const {t, lang} = useWorkspace()
    const {transfer, information} = getOverviewItems(row, data, t, lang)
    const statusColor = row.status === 6 ? 'success' : row.status === 4 ? 'primary' : 'default'
    return (
        <div className={styles.overview}>
            {row.error_string && <Notice danger>{redact(row.error_string)}</Notice>}
            <OverviewSection title={t('details.overview.transfer')} items={transfer.map(([key, label, value]) => [
                key, label, key === 'status' ? <Tag color={statusColor}>{value}</Tag> : value,
            ])}/>
            <OverviewSection title={t('details.overview.information')} items={information.flat()}/>
        </div>
    )
}
