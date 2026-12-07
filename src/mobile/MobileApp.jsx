import React, {useLayoutEffect} from 'react'
import {ConfigProvider, Toast} from 'antd-mobile'
import enUS from 'antd-mobile/es/locales/en-US'
import zhCN from 'antd-mobile/es/locales/zh-CN'
import {getTranslator} from '../common/i18n/index.js'
import {applyTheme} from '../common/theme/colors.js'
import {Workspace} from '../common/workspace/WorkspaceContext.jsx'
import {usePreference} from '../common/workspace/usePreference.js'
import MobileHome from './transfers/MobileHome/MobileHome.jsx'
import {MobileNavigation} from './navigation/MobileNavigation.jsx'
import './theme.css'

const notify = {
    success: (content) => Toast.show({icon: 'success', content}),
    warning: (content) => Toast.show({content}),
    error: (content) => Toast.show({icon: 'fail', content}),
}

export default function MobileApp({openDesktop, takeInitialWorkspace}) {
    const [preference, setLang] = usePreference('language', 'zh')
    const lang = preference === 'en' ? 'en' : 'zh'
    const [dark, setDark] = usePreference('dark', false)
    const switchToDesktop = () =>
        openDesktop().catch(() => {
            notify.error(getTranslator(lang)('settings.home.switchToDesktopFailed'))
        })
    useLayoutEffect(() => {
        const root = document.documentElement
        root.dataset.interface = 'mobile'
        root.dataset.prefersColorScheme = dark ? 'dark' : 'light'
        root.lang = lang === 'zh' ? 'zh-CN' : 'en'
        applyTheme(dark)
        return () => {
            delete root.dataset.interface
            delete root.dataset.prefersColorScheme
        }
    }, [lang, dark])
    return (
        <ConfigProvider locale={lang === 'zh' ? zhCN : enUS}>
            <Workspace
                {...{lang, dark, notify, takeInitialWorkspace}}
                toggleDark={() => setDark(!dark)}
                toggleLang={() => setLang(lang === 'zh' ? 'en' : 'zh')}
            >
                <MobileNavigation>
                    <MobileHome openDesktop={switchToDesktop}/>
                </MobileNavigation>
            </Workspace>
        </ConfigProvider>
    )
}
