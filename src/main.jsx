import React, {useState} from 'react'
import {createRoot} from 'react-dom/client'

function Root({InitialApp, initialMobile, loadInterface, takeInitialWorkspace}) {
    const [view, setView] = useState({App: InitialApp, mobile: initialMobile})
    const {App, mobile} = view

    async function switchInterface() {
        const nextMobile = !mobile
        const {default: NextApp} = await loadInterface(nextMobile)
        setView((current) => (current === view ? {App: NextApp, mobile: nextMobile} : current))
    }

    return <App openMobile={switchInterface} openDesktop={switchInterface} takeInitialWorkspace={takeInitialWorkspace}/>
}

export function mount(props) {
    createRoot(document.getElementById('root')).render(<Root {...props} />)
}
