import {useState} from 'react'
import {rpc} from '../api/workspaceRequests.js'
import {useWorkspace} from '../workspace/WorkspaceContext.jsx'
import {eligible} from './transferActions.js'
import {confirmTransferAction, isSuccessfulTransferResult, readTransferResults} from './transferResults.js'

export function useTransferActionResults(action, targets, close) {
    const {rows, write} = useWorkspace()
    const [results, setResults] = useState(null)
    const candidates = new Set(results
        ? results.filter(({state}) => state === 'failed').map(({hash}) => hash)
        : targets.map((row) => row.hash_string))
    const live = rows.filter((row) => candidates.has(row.hash_string) && eligible(action, row))
    const affected = results ? results.flatMap(({before}) => before ? [before] : []) : live
    const hasPending = !!results?.some(({state}) => state === 'pending')

    function applyResults(next) {
        if (targets.length === 1 && isSuccessfulTransferResult(next[0])) {
            close()
            return
        }
        setResults(next)
    }

    async function submit(options) {
        if (!live.length) return
        let next
        const ok = await write(async () => {
            const updates = new Map((await confirmTransferAction(rpc, action, live, options)).map((item) => [item.hash, item]))
            next = results ? results.map((item) => updates.get(item.hash) ?? item) : [
                ...updates.values(),
                ...targets.filter((row) => !updates.has(row.hash_string))
                    .map((row) => ({hash: row.hash_string, name: row.name, state: 'skipped'})),
            ]
        })
        if (ok) applyResults(next)
    }

    async function recheck() {
        if (!hasPending) return
        let next
        const ok = await write(async () => {
            const pending = results.filter(({state}) => state === 'pending')
            const updates = new Map((await readTransferResults(rpc, action, pending)).map((item) => [item.hash, item]))
            next = results.map((item) => updates.get(item.hash) ?? item)
        })
        if (ok) applyResults(next)
    }

    return {affected, live, results, hasPending, submit, recheck}
}
