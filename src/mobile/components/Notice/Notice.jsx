import React from 'react'
import styles from './Notice.module.css'

export function Notice({children, danger = false}) {
    return <div data-notice className={styles.notice + (danger ? ` ${styles.danger}` : '')}
                role={danger ? 'alert' : 'status'}>{children}</div>
}
