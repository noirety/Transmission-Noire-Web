import React from 'react'
import {Button} from 'antd'
import {
    BarChartOutlined,
    FileAddOutlined,
    FullscreenExitOutlined,
    FullscreenOutlined,
    LinkOutlined,
    MenuOutlined,
    MobileOutlined,
    MoonOutlined,
    SettingOutlined,
    SunOutlined,
    TranslationOutlined
} from '@ant-design/icons'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {IconButton} from '../../../components/IconButton/IconButton.jsx'
import styles from './WorkbenchHeader.module.css'

export default function WorkbenchHeader({openMobile, openFilters, setDialog, fullscreen, toggleFull}) {
    const {t, lang, dark, toggleLang, toggleDark, ready, busy} = useWorkspace()
    return (
        <header className={styles.topbar}>
            <div className={styles.addActions}>
                <Button
                    type="primary"
                    icon={<LinkOutlined/>}
                    disabled={!ready || busy}
                    onClick={() => setDialog({kind: 'link'})}
                >
                    {t('添加链接', 'Add links')}
                </Button>
                <Button
                    icon={<FileAddOutlined/>}
                    disabled={!ready || busy}
                    onClick={() => setDialog({kind: 'file'})}
                >
                    {t('添加文件', 'Add files')}
                </Button>
            </div>
            <IconButton
                className={styles.mobileNav}
                label={t('打开筛选', 'Open filters')}
                icon={<MenuOutlined/>}
                onClick={openFilters}
            />
            <div className={styles.topActions}>
                <IconButton
                    label={t('统计', 'Statistics')}
                    icon={<BarChartOutlined/>}
                    onClick={() => setDialog({kind: 'stats'})}
                />
                <IconButton
                    label={t('设置', 'Settings')}
                    icon={<SettingOutlined/>}
                    disabled={!ready}
                    onClick={() => setDialog({kind: 'settings'})}
                />
                <i className={styles.divider}/>
                <IconButton
                    label={t('切换到移动版', 'Switch to mobile')}
                    icon={<MobileOutlined/>}
                    disabled={busy}
                    onClick={openMobile}
                />
                <Button
                    type="text"
                    icon={<TranslationOutlined/>}
                    aria-label={t('Switch to English', '切换到中文')}
                    onClick={toggleLang}
                >
                    {lang === 'zh' ? 'EN' : '中文'}
                </Button>
                <IconButton
                    label={dark ? t('浅色模式', 'Light mode') : t('深色模式', 'Dark mode')}
                    icon={dark ? <SunOutlined/> : <MoonOutlined/>}
                    onClick={toggleDark}
                />
                <IconButton
                    label={fullscreen ? t('退出全屏', 'Exit full screen') : t('全屏', 'Full screen')}
                    icon={fullscreen ? <FullscreenExitOutlined/> : <FullscreenOutlined/>}
                    onClick={toggleFull}
                />
            </div>
        </header>
    )
}
