import React, {useLayoutEffect, useRef, useState} from 'react'
import styles from './TransferTable.module.css'

const rowHeight = 47
const bufferRows = 8
const scrollStep = 8
const initialVisibleRows = 14

export default function WindowedTableBody({children, ...props}) {
    const body = useRef(null)
    const [visibleRows, setVisibleRows] = useState(initialVisibleRows)
    const [firstRow, setFirstRow] = useState(0)

    useLayoutEffect(() => {
        const viewport = body.current.closest('.ant-table-content')
        const header = body.current.closest('table').tHead
        const scroll = () => setFirstRow(Math.floor(viewport.scrollTop / (rowHeight * scrollStep)) * scrollStep)
        const resize = () => {
            setVisibleRows(Math.max(1, Math.ceil((viewport.clientHeight - header.offsetHeight) / rowHeight)))
            scroll()
        }
        const observer = new ResizeObserver(resize)
        observer.observe(viewport)
        observer.observe(header)
        viewport.addEventListener('scroll', scroll, {passive: true})
        resize()
        return () => {
            observer.disconnect()
            viewport.removeEventListener('scroll', scroll)
        }
    }, [])

    // Ant Design passes its column measurement row separately from the page rows.
    const [measureRow, rows] = children
    const lastFirstRow = Math.max(0, rows.length - visibleRows)
    const offset = Math.min(firstRow, lastFirstRow)
    const start = Math.max(0, offset - bufferRows)
    const end = Math.min(rows.length, offset + visibleRows + scrollStep + bufferRows)

    return (
        <tbody {...props} ref={body} className={`${props.className} ${styles.windowedBody}`}
               style={{'--transfer-row-height': `${rowHeight}px`}}>
            {measureRow}
            {start > 0 && (
                <tr aria-hidden="true" className={styles.rowSpacer}>
                    <td style={{height: start * rowHeight}}/>
                </tr>
            )}
            {rows.slice(start, end)}
            {end < rows.length && (
                <tr aria-hidden="true" className={styles.rowSpacer}>
                    <td style={{height: (rows.length - end) * rowHeight}}/>
                </tr>
            )}
        </tbody>
    )
}
