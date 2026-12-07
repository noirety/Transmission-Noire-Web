export function canMove(queue, ids, direction) {
    if (!ids.size || ids.size === queue.length) return false
    const upward = direction === 'up' || direction === 'top'
    let lastSelected = -Infinity
    let firstUnselected = Infinity
    for (const row of queue) {
        const position = upward ? row.queue_position : -row.queue_position
        if (ids.has(row.hash_string)) lastSelected = Math.max(lastSelected, position)
        else firstUnselected = Math.min(firstUnselected, position)
        if (firstUnselected < lastSelected) return true
    }
    return false
}

export const queueActions = ['top', 'up', 'down', 'bottom']
