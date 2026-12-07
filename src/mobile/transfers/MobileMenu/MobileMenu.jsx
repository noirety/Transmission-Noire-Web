import React, {useState} from 'react'
import {Button, Collapse, Space} from 'antd-mobile'
import {queueActions} from '../../../common/transfers/queue.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import formStyles from '../../components/FormLayout/FormLayout.module.css'

export default function MobileMenu({title, close, items, hidden}) {
    const {t} = useWorkspace()
    const [expandedKeys, setExpandedKeys] = useState([])
    if (hidden) return null

    const queueItems = items.filter(({key}) => queueActions.includes(key))

    function actionButton({key, text, danger, disabled, onClick}) {
        return (
            <Button key={key} block fill="outline" color={danger ? 'danger' : 'default'} disabled={disabled}
                    onClick={onClick}>
                {text}
            </Button>
        )
    }

    return (
        <MobilePage {...{title, close}}>
            <div className={formStyles.form}>
                {items.map((item) => {
                    if (!queueActions.includes(item.key)) return actionButton(item)
                    if (item !== queueItems[0]) return null
                    return (
                        <Collapse key="queue" activeKey={expandedKeys} onChange={setExpandedKeys}>
                            <Collapse.Panel key="queue" title={t('actions.more')} destroyOnClose>
                                <Space block direction="vertical">{queueItems.map(actionButton)}</Space>
                            </Collapse.Panel>
                        </Collapse>
                    )
                })}
            </div>
        </MobilePage>
    )
}
