import React, {useRef} from 'react'
import styles from './ColumnResizeHandle.module.css'

const maxColumnWidth = 8192

export function clampColumnWidth(width, minWidth) {
    return Math.max(minWidth, Math.min(maxColumnWidth, Math.round(width)))
}

export default function ColumnResizeHandle({label, width, minWidth, startEdge, onResize}) {
    const drag = useRef(null)
    const direction = startEdge ? -1 : 1

    function measuredWidth(handle) {
        return Math.round(handle.closest('th').getBoundingClientRect().width)
    }

    function start(event) {
        if (event.button !== 0 || !event.isPrimary) return
        const handle = event.currentTarget
        event.preventDefault()
        event.stopPropagation()
        handle.focus({preventScroll: true})
        handle.setPointerCapture(event.pointerId)
        drag.current = {pointerId: event.pointerId, x: event.clientX, width: measuredWidth(handle)}
        handle.dataset.resizing = ''
    }

    function widthAt(event, initial) {
        return clampColumnWidth(initial.width + (event.clientX - initial.x) * direction, minWidth)
    }

    function move(event) {
        const initial = drag.current
        if (initial?.pointerId !== event.pointerId) return
        const offset = (widthAt(event, initial) - initial.width) * direction
        event.currentTarget.style.setProperty('--column-resize-offset', `${offset}px`)
    }

    function clear(event) {
        if (drag.current?.pointerId !== event.pointerId) return
        drag.current = null
        delete event.currentTarget.dataset.resizing
        event.currentTarget.style.removeProperty('--column-resize-offset')
    }

    function finish(event) {
        const initial = drag.current
        if (initial?.pointerId !== event.pointerId) return
        const nextWidth = widthAt(event, initial)
        clear(event)
        if (nextWidth !== initial.width) onResize(nextWidth)
    }

    function resizeWithKeyboard(event) {
        event.stopPropagation()
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const current = measuredWidth(event.currentTarget)
        const step = event.key === 'ArrowRight' ? 8 : -8
        const nextWidth = clampColumnWidth(current + step * direction, minWidth)
        if (nextWidth !== current) onResize(nextWidth)
    }

    return (
        <span
            role="separator"
            tabIndex={0}
            aria-label={label}
            aria-orientation="vertical"
            aria-valuemin={minWidth}
            aria-valuemax={maxColumnWidth}
            aria-valuenow={width}
            title={label}
            className={startEdge ? `${styles.columnResizeHandle} ${styles.startEdge}` : styles.columnResizeHandle}
            onFocus={(event) => event.currentTarget.setAttribute('aria-valuenow', measuredWidth(event.currentTarget))}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={clear}
            onLostPointerCapture={clear}
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onKeyDown={resizeWithKeyboard}
        />
    )
}
