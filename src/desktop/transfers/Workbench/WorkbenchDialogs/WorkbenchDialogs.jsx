import React, {lazy, useEffect, useState} from 'react'
import {Spin} from 'antd'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import LazyRegion from '../../../../common/components/LazyRegion/LazyRegion.jsx'
import styles from './WorkbenchDialogs.module.css'

const ActionDialog = lazy(() => import('../../ActionDialog/ActionDialog.jsx'))
const Statistics = lazy(() => import('../../../monitoring/Statistics/Statistics.jsx'))
const AddDialog = lazy(() => import('../../AddDialog/AddDialog.jsx'))
const Preferences = lazy(() => import('../../../settings/Preferences/Preferences.jsx'))
const Limits = lazy(() => import('../../../settings/Limits/Limits.jsx'))

function DialogLoading() {
    const {t} = useWorkspace()
    const [visible, setVisible] = useState(false)
    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), 250)
        return () => clearTimeout(timer)
    }, [])
    return (
        <div className={styles.dialogLoading} role="status">
            {visible && (
                <div>
                    <Spin size="small" aria-hidden="true"/>
                    {t('正在打开弹窗…', 'Opening dialog…')}
                </div>
            )}
        </div>
    )
}

export default function WorkbenchDialogs({dialog, close}) {
    const [presetsOpen, setPresetsOpen] = useState(false)
    return (
        <>
            {dialog && <LazyRegion key={dialog.kind} floating onClose={close} loading={<DialogLoading/>}>
                {dialog.kind === 'settings' && <Preferences close={close}/>}
                {dialog.kind === 'stats' && <Statistics close={close}/>}
                {dialog.kind === 'limits' && <Limits close={close}/>}
                {dialog.kind === 'action' && (
                    <ActionDialog {...dialog} close={close} onPresets={() => setPresetsOpen(true)}/>
                )}
                {['link', 'file'].includes(dialog.kind) && (
                    <AddDialog {...dialog} close={close} onPresets={() => setPresetsOpen(true)}/>
                )}
            </LazyRegion>}
            {presetsOpen && <LazyRegion floating onClose={() => setPresetsOpen(false)} loading={<DialogLoading/>}>
                <Preferences initial="locations" zIndex={1200} close={() => setPresetsOpen(false)}/>
            </LazyRegion>}
        </>
    )
}
