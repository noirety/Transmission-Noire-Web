import {useRef} from 'react'

function isSelectionTarget(target) {
    const control = target.closest('button, a, input, label, [role="button"], [contenteditable]')
    return !control || !!control.closest('[data-range-select]')
}

export function useRangeSelection(rows, onSelect) {
    const anchor = useRef(null)
    const press = useRef(null)

    function setAnchor(key) {
        anchor.current = key
    }

    function rowEvents(key) {
        return {
            onPointerDownCapture(event) {
                press.current = event.pointerType === 'mouse' && event.button === 0
                    ? {x: event.clientX, y: event.clientY} : null
            },
            onMouseDownCapture(event) {
                if (event.button === 0 && event.shiftKey && isSelectionTarget(event.target)) event.preventDefault()
            },
            onClickCapture(event) {
                if (!isSelectionTarget(event.target)) return
                const startPoint = press.current
                press.current = null
                if (event.detail && startPoint &&
                    Math.hypot(event.clientX - startPoint.x, event.clientY - startPoint.y) > 6) {
                    event.preventDefault()
                    event.stopPropagation()
                    return
                }
                if (!event.shiftKey) {
                    setAnchor(key)
                    return
                }
                event.preventDefault()
                event.stopPropagation()
                const end = rows.findIndex((row) => row.hash_string === key)
                const start = rows.findIndex((row) => row.hash_string === anchor.current)
                if (start < 0) {
                    setAnchor(key)
                    onSelect([key])
                    return
                }
                onSelect(rows.slice(Math.min(start, end), Math.max(start, end) + 1).map((row) => row.hash_string))
            },
        }
    }

    return {setAnchor, rowEvents}
}
