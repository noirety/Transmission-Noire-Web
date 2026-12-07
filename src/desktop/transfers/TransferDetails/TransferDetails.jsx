import React, {lazy, useState} from 'react'
import {Pagination, Spin, Tabs} from 'antd'
import {CaretDownOutlined, CaretUpOutlined} from '@ant-design/icons'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {IconButton} from '../../components/IconButton/IconButton.jsx'
import LazyRegion from '../../../common/components/LazyRegion/LazyRegion.jsx'
import styles from './TransferDetails.module.css'
import inspectorStyles from './Inspector/Inspector.module.css'

const Inspector = lazy(() => import('./Inspector/Inspector.jsx'))

export default function TransferDetails({row, expanded, setExpanded, page, pageSize, pageSizeOptions, total, changePage}) {
    const {t} = useWorkspace()
    const [tab, setTab] = useState('overview')
    const visible = !!row && expanded
    const tabs = [
        ['overview', t('概览', 'Overview')],
        ['files', t('文件', 'Files')],
        ['peers', t('节点', 'Peers')],
        ['trackers', 'Tracker'],
        ['options', t('选项', 'Options')],
    ]
    return (
        <Tabs
            id="transfer-details"
            size="small"
            className={visible ? styles.transferBottom : `${styles.transferBottom} ${styles.collapsed}`}
            tabBarGutter={3}
            activeKey={tab}
            onTabClick={(next) => {
                setTab(next)
                setExpanded(true)
            }}
            renderTabBar={(props, TabBar) => (
                <div className={styles.transferListFooter}>
                    <IconButton
                        className={styles.transferDetailToggle}
                        label={visible ? t('收起详情', 'Collapse details') : t('展开详情', 'Expand details')}
                        icon={visible ? <CaretDownOutlined/> : <CaretUpOutlined/>}
                        aria-controls={`transfer-details-panel-${tab}`}
                        aria-expanded={visible}
                        disabled={!row}
                        onClick={() => setExpanded(!visible)}
                    />
                    <TabBar {...props} className={styles.transferDetailTabs}/>
                    <nav className={styles.tablePagination} aria-label={t('任务列表分页', 'Transfer list pagination')}>
                        <Pagination
                            size="small"
                            current={page}
                            pageSize={pageSize}
                            total={total}
                            pageSizeOptions={pageSizeOptions}
                            showSizeChanger={{
                                'aria-label': t('每页条数', 'Transfers per page'),
                                style: {width: 112},
                                showSearch: false,
                                placement: 'topRight',
                                getPopupContainer: (trigger) => trigger.ownerDocument.body,
                            }}
                            showLessItems
                            showTotal={(count) => t(`共 ${count} 条`, `${count} total`)}
                            onChange={changePage}
                        />
                    </nav>
                </div>
            )}
            items={tabs.map(([key, label]) => ({
                key,
                label,
                disabled: !row,
                children: key === tab && row && (
                    <LazyRegion key={row.hash_string}
                                loading={<section className={inspectorStyles.inspector}><Spin/></section>}>
                        <Inspector row={row} tab={key} expanded={visible}/>
                    </LazyRegion>
                ),
            }))}
        />
    )
}
