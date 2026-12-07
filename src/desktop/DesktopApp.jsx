import React, {useCallback, useLayoutEffect} from 'react'
import {App, ConfigProvider, theme} from 'antd'
import zhCN from 'antd/locale/zh_CN'
import enGB from 'antd/locale/en_GB'
import {getTranslator} from '../common/i18n/index.js'
import {applyTheme, themeColors} from '../common/theme/colors.js'
import {Workspace} from '../common/workspace/WorkspaceContext.jsx'
import {usePreference} from '../common/workspace/usePreference.js'
import Workbench from './transfers/Workbench/Workbench.jsx'
import './theme.css'

function darkAlgorithm(seed) {
    // Keep the shared colors when Ant Design adjusts its dark palettes.
    return {
        ...theme.darkAlgorithm(seed),
        colorPrimary: seed.colorPrimary,
        colorLink: seed.colorLink,
        colorInfo: seed.colorInfo,
        colorSuccess: seed.colorSuccess,
        colorWarning: seed.colorWarning,
        colorError: seed.colorError,
    }
}

export default function DesktopApp({openMobile, takeInitialWorkspace}) {
    const [lang, setLang] = usePreference('language', 'zh'),
        [dark, setDark] = usePreference('dark', false)
    const colors = themeColors[dark ? 'dark' : 'light']
    useLayoutEffect(() => {
        document.documentElement.dataset.interface = 'desktop'
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
        applyTheme(dark)
        return () => {
            delete document.documentElement.dataset.interface
        }
    }, [lang, dark])
    return (
        <ConfigProvider
            locale={lang === 'zh' ? zhCN : enGB}
            theme={{
                algorithm: dark ? darkAlgorithm : theme.defaultAlgorithm,
                token: {
                    colorPrimary: colors.primary,
                    colorPrimaryHover: colors.primaryHover,
                    colorPrimaryActive: colors.primaryActive,
                    colorPrimaryBg: colors.selected,
                    colorPrimaryBgHover: colors.selectedHover,
                    colorPrimaryBorder: colors.primary,
                    colorPrimaryText: colors.primary,
                    colorPrimaryTextHover: colors.primaryHover,
                    colorPrimaryTextActive: colors.primaryActive,
                    colorLink: colors.primary,
                    colorLinkHover: colors.primaryHover,
                    colorLinkActive: colors.primaryActive,
                    colorInfo: colors.info,
                    colorInfoBg: colors.infoBg,
                    colorSuccess: colors.success,
                    colorSuccessBg: colors.successBg,
                    colorWarning: colors.warning,
                    colorWarningBg: colors.warningBg,
                    colorError: colors.danger,
                    colorErrorBg: colors.dangerBg,
                    colorBgLayout: colors.canvas,
                    colorBgContainer: colors.surface,
                    colorBgElevated: colors.raised,
                    colorText: colors.text,
                    colorTextSecondary: colors.muted,
                    colorBorder: colors.controlBorder,
                    colorBorderSecondary: colors.line,
                    borderRadius: 6,
                    fontFamily: '"Inter", "Segoe UI", "Microsoft YaHei UI", sans-serif',
                    fontSize: 13,
                    controlHeight: 34,
                },
                components: {
                    Table: {
                        cellPaddingBlockSM: 9,
                        cellPaddingInlineSM: 9,
                        headerBg: 'var(--side)',
                        headerSortActiveBg: 'var(--selected)',
                        fixedHeaderSortActiveBg: 'var(--selected)',
                        headerSortHoverBg: 'var(--hover)',
                        bodySortBg: 'var(--soft)',
                        rowHoverBg: 'var(--soft)',
                        rowSelectedBg: 'var(--selected)',
                        rowSelectedHoverBg: 'var(--selected-hover)',
                    },
                    Button: {
                        primaryColor: colors.onSolid,
                        dangerColor: colors.onSolid,
                        primaryShadow: 'none',
                        defaultShadow: 'none',
                    },
                    Form: {itemMarginBottom: 13},
                    Checkbox: {colorWhite: colors.onSolid},
                },
            }}
        >
            <App>
                <DesktopWorkspace {...{lang, dark, setLang, setDark, openMobile, takeInitialWorkspace}} />
            </App>
        </ConfigProvider>
    )
}

function DesktopWorkspace({lang, dark, setLang, setDark, openMobile, takeInitialWorkspace}) {
    const {message} = App.useApp()
    const translate = getTranslator(lang)
    const t = useCallback((key, options) => {
        // Desktop components still pass inline Chinese and English strings.
        if (typeof options === 'string') return lang === 'zh' ? key : options
        return translate(key, options)
    }, [lang, translate])
    const switchToMobile = () =>
        openMobile().catch(() => {
            message.error(lang === 'zh' ? '移动版加载失败，请重试。' : 'Could not load the mobile interface. Try again.')
        })
    return (
        <Workspace
            {...{lang, dark, t}}
            notify={message}
            takeInitialWorkspace={takeInitialWorkspace}
            toggleDark={() => setDark(!dark)}
            toggleLang={() => setLang(lang === 'zh' ? 'en' : 'zh')}
        >
            <Workbench openMobile={switchToMobile}/>
        </Workspace>
    )
}
