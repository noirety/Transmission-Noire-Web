import React from 'react'
import {Alert, Descriptions, Typography} from 'antd'
import {useWorkspace} from '../../../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../../../common/api/transmissionRpc.js'
import {getOverviewItems} from '../../../../../common/transfers/transferDetails.js'
import {Status} from '../../../TransferTable/Status/Status.jsx'
import styles from './Overview.module.css'

const transferColumns = {xs: 1, sm: 2, md: 2, lg: 3}
const informationColumns = {xs: 1, sm: 3, md: 3, lg: 3}
const wideSpan = {sm: 2}
const classNames = {header: styles.header, label: styles.label, content: styles.value}

function OverviewSection({title, items, row, column}) {
    return (
        <Descriptions
            size="small"
            title={<h3>{title}</h3>}
            className={styles.section}
            classNames={classNames}
            column={column}
            colon={false}
            items={items.map(([key, label, value, span]) => {
                const text = <span className={styles.text} title={value}>{value}</span>
                return {
                    key,
                    label,
                    children: key === 'status' ? <Status row={row}/>
                        : key === 'location' && row.download_dir
                            ? <Typography.Text className={styles.copyable} copyable={{text: value}}>{text}</Typography.Text>
                            : text,
                    span,
                }
            })}
        />
    )
}

export function Overview({r, d}) {
    const {t, lang} = useWorkspace()
    const {transfer, information} = getOverviewItems(r, d, t, lang)
    const informationItems = information.flatMap((items) => {
        if (items.length !== 2) return items
        const [first, second] = items
        const widerKey = first[2].length > second[2].length ? first[0] : second[0]
        return items.map(([key, label, value]) => [key, label, value, key === widerKey ? wideSpan : undefined])
    })
    return (
        <div className={styles.overview}>
            {r.error_string && <Alert type="warning" message={redact(r.error_string)}/>}
            <OverviewSection title={t('传输', 'Transfer')} items={transfer} row={r} column={transferColumns}/>
            <OverviewSection title={t('信息', 'Information')} items={informationItems} row={r} column={informationColumns}/>
        </div>
    )
}
