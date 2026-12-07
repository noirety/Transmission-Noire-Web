import {useRef, useState} from 'react'
import {rpc} from '../api/workspaceRequests.js'
import {useWorkspace} from '../workspace/WorkspaceContext.jsx'
import {planTorrentAddBatch, submitTorrentBatch} from './torrentAddBatch.js'

export function useTorrentAddBatch(entries, {path, start, priority, labels}, onEntryStart) {
    const {ready, busy, version, t, write} = useWorkspace()
    const [results, setResults] = useState({})
    const [working, setWorking] = useState(false)
    const inFlight = useRef(false)
    const {pending, labelsOnly, canSubmit: hasWork} = planTorrentAddBatch(entries, results, path)
    const canSubmit = ready && !busy && !working && hasWork

    function clearResults(keys) {
        setResults((current) => {
            const next = {...current}
            for (const key of keys) delete next[key]
            return next
        })
    }

    function clearResult(key) {
        clearResults([key])
    }

    async function submit() {
        if (!canSubmit || inFlight.current) return
        inFlight.current = true
        setWorking(true)
        try {
            const options = {path, start, priority, version, labels}
            await write(() => submitTorrentBatch(rpc, pending, options, t, results, (key, result) => {
                if (result.state === 'sending') onEntryStart?.(key)
                setResults((current) => ({...current, [key]: result}))
            }))
        } finally {
            inFlight.current = false
            setWorking(false)
        }
    }

    return {results, labelsOnly, canSubmit, working, submit, clearResult, clearResults}
}
