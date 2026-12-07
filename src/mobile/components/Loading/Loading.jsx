import React from 'react'
import {DotLoading} from 'antd-mobile'
import styles from './Loading.module.css'

export function Loading({children}) {
    return <div className={styles.loading} role="status">{children} <DotLoading/></div>
}
