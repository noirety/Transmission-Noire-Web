import React from 'react'
import DashboardOutlined from '@ant-design/icons/es/icons/DashboardOutlined'
import DesktopOutlined from '@ant-design/icons/es/icons/DesktopOutlined'
import MoonOutlined from '@ant-design/icons/es/icons/MoonOutlined'
import {
  CheckShieldOutline,
  FolderOutline,
  GlobalOutline,
  LinkOutline,
  RightOutline,
  UnorderedListOutline
} from 'antd-mobile-icons'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {settingsSchema} from '../../../common/settings/settingsSchema.js'
import {Field} from '../../components/Field/Field.jsx'
import {useMobileScreen} from '../../navigation/MobileNavigation.jsx'
import Presets from '../Presets/Presets.jsx'
import {ServerSettings} from '../ServerSettings/ServerSettings.jsx'
import {Limits} from '../Limits/Limits.jsx'
import {TabPage} from '../../components/TabPage/TabPage.jsx'
import styles from './MobileSettings.module.css'

const serverIcons = {
    torrents: UnorderedListOutline,
    peers: CheckShieldOutline,
    network: LinkOutline,
    presets: FolderOutline
}

function SettingLabel({icon: Icon, children}) {
    return (
        <span className={styles.settingsLabel}>
      <span className={styles.settingsIcon} aria-hidden="true"><Icon/></span>
      <span>{children}</span>
    </span>
    )
}

function SettingsAction({icon, children, onClick, disabled, detail}) {
    return (
        <button type="button" className={styles.settingsAction} disabled={disabled} onClick={onClick}>
            <SettingLabel icon={icon}>{children}</SettingLabel>
            {detail ? <span className={styles.settingsDetail}>{detail}</span>
                : <RightOutline className={styles.settingsArrow} aria-hidden="true"/>}
        </button>
    )
}

export default function MobileSettings({openDesktop}) {
    const {t, dark, toggleDark, toggleLang, session, ready, busy, write} = useWorkspace()
    const [section, openPage, closePage, goHome] = useMobileScreen('settingsPage')
    const titles = {
        torrents: t('settings.home.torrentsAndQueue'), peers: t('settings.home.peersAndBlocklist'),
        network: t('settings.home.networkAndPorts'), presets: t('settings.presets.title')
    }
    return (
        <>
            <TabPage>
                <div className={styles.settings}>
                    <section className={styles.settingsGroup}>
                        <h3>{t('settings.home.interface')}</h3>
                        <div className={styles.settingsRows}>
                            <Field type="switch"
                                   label={<SettingLabel icon={MoonOutlined}>{t('settings.home.darkMode')}</SettingLabel>}
                                   value={dark} onChange={toggleDark}/>
                            <SettingsAction icon={GlobalOutline} detail={t('settings.home.switchToLanguage')}
                                            onClick={toggleLang}>
                                {t('settings.home.switchLanguage')}
                            </SettingsAction>
                            <SettingsAction icon={DesktopOutlined} disabled={busy} onClick={() => goHome(openDesktop)}>
                                {t('settings.home.switchToDesktop')}
                            </SettingsAction>
                        </div>
                    </section>
                    <section className={styles.settingsGroup}>
                        <h3>{t('settings.home.speedControls')}</h3>
                        <div className={styles.settingsRows}>
                            <Field type="switch" label={<SettingLabel
                                icon={DashboardOutlined}>{t('settings.limits.alternativeLimits')}</SettingLabel>}
                                   disabled={!ready || busy} value={session.alt_speed_enabled}
                                   onChange={(value) => write(() => rpc.call('session_set', {alt_speed_enabled: value}), t('settings.home.alternativeLimitsUpdated'))}/>
                            <SettingsAction icon={DashboardOutlined} disabled={!ready || busy}
                                            onClick={() => openPage('limits')}>
                                {t('settings.limits.speedLimits')}
                            </SettingsAction>
                        </div>
                    </section>
                    <section className={styles.settingsGroup}>
                        <h3>{t('settings.home.serverAndStorage')}</h3>
                        <div className={styles.settingsRows}>
                            {Object.entries(titles).map(([key, label]) => (
                                <SettingsAction key={key} icon={serverIcons[key]}
                                                disabled={key !== 'presets' && (!ready || busy)}
                                                onClick={() => openPage(key)}>{label}</SettingsAction>
                            ))}
                        </div>
                    </section>
                </div>
            </TabPage>
            {section === 'presets' && <Presets close={closePage}/>}
            {section === 'limits' && <Limits close={closePage}/>}
            {section in settingsSchema &&
                <ServerSettings key={section} title={titles[section]} section={section} close={closePage}/>}
        </>
    )
}
