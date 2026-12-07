import React, {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react'
import {isUncertainRpcError, redact} from '../api/transmissionRpc.js'
import {changeWindow, loadWorkspace, rpc} from '../api/workspaceRequests.js'
import {getTranslator} from '../i18n/index.js'
import {updateTorrentRows} from '../transfers/transferList.js'
import {usePreference} from './usePreference.js'

const Context = createContext(null)

const fullListInterval = 300000

export const useWorkspace = () => useContext(Context)

export function Workspace({children, lang, dark, toggleLang, toggleDark, notify, takeInitialWorkspace, t = getTranslator(lang)}) {
    const [data, setData] = useState({
        rows: [],
        stats: {},
        session: {},
        free: null,
        time: 0,
        error: '',
        revision: 0,
    })
    const state = useRef(data)
    const listSync = useRef(null)
    const metrics = useRef({})
    const [busy, setBusy] = useState(false)
    const lock = useRef(false),
        pending = useRef(null),
        configTime = useRef(0)
    const [presets, setPresets] = usePreference('presets', [])
    const [aliases, setAliases] = usePreference('aliases', {})
    const refresh = useCallback(async (force = false) => {
        if (pending.current) {
            if (!force) return pending.current
            await pending.current
            return refresh(true)
        }
        const work = (async () => {
            try {
                const now = Date.now()
                const sync = listSync.current
                const sameConnection = sync && sync.connectionRevision === rpc.connectionRevision
                const slow = force || !sameConnection || state.current.error || now - configTime.current >= 60000
                const useChanges = !force && sameConnection && !state.current.error &&
                    now >= sync.lastList && now - sync.lastList < changeWindow && now - sync.lastFull < fullListInterval
                const prefetched = takeInitialWorkspace?.()
                const {session, list, stats, free, incremental, listStarted, connectionRevision} = prefetched
                    ? await prefetched
                    : await loadWorkspace(slow ? undefined : state.current.session, useChanges ? sync.lastList : undefined)
                const time = Date.now()
                const next = {
                    session,
                    stats: state.current.stats,
                    rows: updateTorrentRows(state.current.rows, list, incremental),
                    free: state.current.free,
                    time,
                    error: '',
                    revision: state.current.revision + (force ? 1 : 0),
                }
                listSync.current = {
                    lastList: listStarted,
                    lastFull: incremental ? sync.lastFull : listStarted,
                    connectionRevision,
                }
                state.current = next
                setData(next)
                if (slow) configTime.current = time
                for (const [key, request] of [['stats', stats], ['free', free]]) {
                    if (!request || metrics.current[key] === request) continue
                    metrics.current[key] = request
                    void request.then((value) => {
                        if (metrics.current[key] !== request || value === undefined) return
                        state.current = {...state.current, [key]: value}
                        setData(state.current)
                    })
                }
                return true
            } catch (error) {
                configTime.current = 0
                const next = {...state.current, error: redact(error.message)}
                state.current = next
                setData(next)
                return false
            }
        })()
        pending.current = work
        try {
            return await work
        } finally {
            pending.current = null
        }
    }, [takeInitialWorkspace])
    useEffect(() => {
        let timer,
            active = true
        const tick = async () => {
            clearTimeout(timer)
            await refresh()
            if (active) {
                clearTimeout(timer)
                timer = setTimeout(tick, document.hidden ? 60000 : 5000)
            }
        }
        tick()
        document.addEventListener('visibilitychange', tick)
        return () => {
            active = false
            metrics.current = {}
            clearTimeout(timer)
            document.removeEventListener('visibilitychange', tick)
        }
    }, [refresh])
    const write = async (fn, success) => {
        if (lock.current || !state.current.time || state.current.error) return false
        lock.current = true
        setBusy(true)
        try {
            await fn()
            const ok = await refresh(true)
            if (ok && success) notify.success(success)
            if (!ok)
                notify.warning(
                    t('actions.notice.confirmAfterReconnect'),
                )
            return true
        } catch (e) {
            await refresh(true)
            if (isUncertainRpcError(e))
                notify.warning(t('actions.notice.unconfirmed'))
            else notify.error(redact(e.message))
            return false
        } finally {
            lock.current = false
            setBusy(false)
        }
    }
    const version = data.session.rpc_version ?? (rpc.modern ? 18 : 0)
    return (
        <Context.Provider
            value={{
                ...data,
                busy,
                ready: !!data.time && !data.error,
                version,
                refresh,
                write,
                t,
                lang,
                dark,
                toggleDark,
                toggleLang,
                presets,
                setPresets,
                aliases,
                setAliases,
            }}
        >
            {children}
        </Context.Provider>
    )
}
