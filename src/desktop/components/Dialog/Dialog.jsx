import React from 'react'
import {Modal} from 'antd'
import styles from './Dialog.module.css'

export function Dialog(props) {
    return <Modal {...props} className={styles.dialog}/>
}
