import {useEffect, useState} from 'react'

const successfulStates = new Set(['confirmed', 'submitted', 'verifying', 'announce_observed'])
const autoCloseSeconds = 2

export function useTransferActionAutoClose({results, targetCount, busy, close}) {
    const [secondsLeft, setSecondsLeft] = useState(autoCloseSeconds)
    const autoClose = !busy && targetCount > 1 &&
        results?.length === targetCount && results.every(({state}) => successfulStates.has(state))

    useEffect(() => {
        if (!autoClose) return
        setSecondsLeft(autoCloseSeconds)
        const tick = setTimeout(() => setSecondsLeft(autoCloseSeconds - 1), 1000)
        const finish = setTimeout(close, autoCloseSeconds * 1000)
        return () => {
            clearTimeout(tick)
            clearTimeout(finish)
        }
    }, [autoClose, close])

    return autoClose ? secondsLeft : null
}
