import {loadWorkspace} from './common/api/workspaceRequests.js'
import {applyTheme} from './common/theme/colors.js'
import {persist} from './common/workspace/preferences.js'

applyTheme(persist.read('dark', false))

const narrowViewport = window.matchMedia('(max-width: 699px)')

function isMobileDevice() {
    const {userAgent, userAgentData, maxTouchPoints} = navigator
    return (
        userAgentData?.mobile === true ||
        /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) ||
        (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) ||
        narrowViewport.matches
    )
}

function loadInterface(mobile) {
    return mobile ? import('./mobile/MobileApp.jsx') : import('./desktop/DesktopApp.jsx')
}

const initialMobile = isMobileDevice()
let reloadTimer
narrowViewport.addEventListener('change', () => {
    clearTimeout(reloadTimer)
    if (isMobileDevice() === initialMobile) return
    reloadTimer = setTimeout(() => {
        if (isMobileDevice() !== initialMobile) location.reload()
    }, 200)
})

const interfaceReady = Promise.all([loadInterface(initialMobile), import('./main.jsx')])
let initialWorkspace = loadWorkspace()
// The RPC can finish before React has mounted.
void initialWorkspace.catch(() => {
})

function takeInitialWorkspace() {
    const request = initialWorkspace
    initialWorkspace = undefined
    return request
}

interfaceReady
    .then(([{default: InitialApp}, {mount}]) => {
        mount({InitialApp, initialMobile, loadInterface, takeInitialWorkspace})
    })
    .catch(async () => {
        const error = document.getElementById('startup-error')
        const retry = error.querySelector('button')
        retry.onclick = () => location.reload()
        error.hidden = false
        const localization = await import('./common/i18n/index.js').catch(() => null)
        if (!localization) return
        const t = localization.getTranslator(persist.read('language', 'zh'))
        error.querySelector('p').textContent = t('loading.interfaceFailed')
        retry.textContent = t('loading.reload')
    })
