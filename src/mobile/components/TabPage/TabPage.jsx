import React from 'react'
import styles from './TabPage.module.css'

export function TabPage({children}) {
    return <main className={styles.tabPage}>{children}</main>
}
