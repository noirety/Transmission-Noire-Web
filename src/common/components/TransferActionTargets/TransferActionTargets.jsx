import React from 'react'
import {transferActionStateLabels} from '../../transfers/transferResults.js'

export default function TransferActionTargets({action, className, affected, results, limit, renderTarget, children, t}) {
    const states = Object.fromEntries(Object.entries(transferActionStateLabels).map(([state, label]) => [state, t(label)]))
    const byHash = new Map(results?.map((item) => [item.hash, item]))
    const counts = new Map()
    for (const {state} of results ?? []) counts.set(state, (counts.get(state) ?? 0) + 1)
    return (
        <>
            <ul className={className}>
                {(limit === undefined ? affected : affected.slice(0, limit)).map((row) => {
                    const result = byHash.get(row.hash_string)
                    const status = states[result?.state]
                    return (
                        <li key={row.hash_string}>
                            {renderTarget ? renderTarget({row, result, status}) : (
                                <>
                                    {row.name}
                                    {action === 'delete' && <small>{row.download_dir}</small>}
                                    {result && <small>{status}{result.detail ? ' · ' + result.detail : ''}</small>}
                                </>
                            )}
                        </li>
                    )
                })}
            </ul>
            {children}
            {results && <p role="status">{Object.keys(states).filter((state) => counts.has(state))
                .map((state) => t('actions.result.count', {status: states[state], count: counts.get(state)})).join(' · ')}</p>}
            {results && action === 'delete' && <p>{t('actions.result.removalCheck')}</p>}
        </>
    )
}
