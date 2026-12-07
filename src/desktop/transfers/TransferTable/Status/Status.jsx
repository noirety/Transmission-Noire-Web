import React from 'react'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {statusName} from '../../../../common/transfers/transferLabels.js'
import styles from './Status.module.css'

export function Status({row}) {
    const {t} = useWorkspace()
    return (
        <span className={styles.status} data-status={row.status}>
            <i/>
            {statusName(row.status, t)}
        </span>
    )
}
