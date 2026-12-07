import React, {createContext, useCallback, useContext, useLayoutEffect, useRef, useState} from 'react'
import {useWorkspace} from '../../common/workspace/WorkspaceContext.jsx'

const historyKey = 'transmission.mobile.screens'
const Navigation = createContext(null)
const readScreens = (state) => Array.isArray(state?.[historyKey]) ? state[historyKey] : []

export function MobileNavigation({children}) {
    const {busy} = useWorkspace()
    const [screens, setScreens] = useState(() => readScreens(history.state))
    const current = useRef(screens)
    const busyRef = useRef(busy)
    const pendingBack = useRef(null)

    useLayoutEffect(() => {
        busyRef.current = busy
    }, [busy])

    useLayoutEffect(() => {
        function handlePop(event) {
            const next = readScreens(event.state)
            const pending = pendingBack.current
            pendingBack.current = null

            // Keep the current screen while an RPC write is in progress.
            if (!pending && busyRef.current && next.length < current.current.length) {
                history.go(current.current.length - next.length)
                return
            }
            current.current = next
            setScreens(next)
            if (!next.length) pending?.afterHome?.()
        }

        window.addEventListener('popstate', handlePop)
        return () => window.removeEventListener('popstate', handlePop)
    }, [])

    const open = useCallback((name, value, replace = false) => {
        if (pendingBack.current) return
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2)
        const previous = current.current
        const next = [...(replace ? previous.slice(0, -1) : previous), {name, value, id}]
        const state = {...history.state, [historyKey]: next}
        if (replace && previous.length) history.replaceState(state, '')
        else history.pushState(state, '')
        current.current = next
        setScreens(next)
    }, [])

    const close = useCallback((id) => {
        if (!id || current.current.at(-1)?.id !== id || pendingBack.current) return
        pendingBack.current = {}
        history.back()
    }, [])

    const goHome = useCallback((afterHome) => {
        if (pendingBack.current) return
        const depth = current.current.length
        if (!depth) {
            afterHome()
            return
        }
        pendingBack.current = {afterHome}
        history.go(-depth)
    }, [])

    return <Navigation.Provider value={{screens, open, close, goHome}}>{children}</Navigation.Provider>
}

export function useMobileScreen(name) {
    const {screens, open, close, goHome} = useContext(Navigation)
    const screen = [...screens].reverse().find((screen) => screen.name === name)
    const show = useCallback((value, replace) => open(name, value, replace), [name, open])
    const back = useCallback(() => close(screen?.id), [close, screen?.id])
    return [screen?.value, show, back, goHome]
}
