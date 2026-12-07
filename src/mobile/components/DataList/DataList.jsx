import React from 'react'
import {List} from 'antd-mobile'
import styles from './DataList.module.css'

export function DataList({items, title}) {
    return (
        <List header={title} mode="card" className={styles.dataList}>
            {items.map(([key, value]) => <List.Item key={key} description={value ?? '—'}>{key}</List.Item>)}
        </List>
    )
}
