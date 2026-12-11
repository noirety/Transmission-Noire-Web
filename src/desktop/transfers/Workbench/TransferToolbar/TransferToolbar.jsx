import React from 'react'
import {Button, Dropdown, Input} from 'antd'
import {
    CaretRightOutlined,
    FilterOutlined,
    MoreOutlined,
    OrderedListOutlined,
    PauseOutlined,
    SearchOutlined,
    SyncOutlined
} from '@ant-design/icons'
import {queueActions} from '../../../../common/transfers/queue.js'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {IconButton} from '../../../components/IconButton/IconButton.jsx'
import styles from './TransferToolbar.module.css'

export default function TransferToolbar({
                                            name, shownCount, selectedCount, filter, filtered, sort, labels,
                                            canAct, onAction, clear, changeSort, changeFilter
                                        }) {
    const {t, rows} = useWorkspace()
    const moreLabel = t('更多', 'More')
    const queueItems = queueActions.map((key) => ({key, label: labels[key], disabled: !canAct(key)}))
    return (
        <div className={styles.listHead}>
            <div className={styles.listTitle}>
                <h1>{name}</h1>
                <span>
                    {shownCount} / {rows.length}
                </span>
            </div>
            <div className={styles.commandButtons}>
                {['stop', 'start'].map((k) => (
                    <Button
                        size="small"
                        key={k}
                        icon={k === 'stop' ? <PauseOutlined/> : <CaretRightOutlined/>}
                        disabled={!canAct(k)}
                        onClick={() => onAction(k)}
                    >
                        {k === 'stop'
                            ? selectedCount
                                ? t('暂停所选', 'Pause selected')
                                : t('暂停全部', 'Pause all')
                            : selectedCount
                                ? t('继续所选', 'Resume selected')
                                : t('继续全部', 'Resume all')}
                    </Button>
                ))}
                <Button
                    size="small"
                    icon={<SyncOutlined/>}
                    disabled={!canAct('announce')}
                    onClick={() => onAction('announce')}
                    title={
                        selectedCount
                            ? t('重新汇报所选任务', 'Reannounce selected torrents')
                            : t('重新汇报全部任务', 'Reannounce all torrents')
                    }
                >
                    {labels.announce}
                </Button>
                <Dropdown trigger={['click']} menu={{items: queueItems, onClick: ({key}) => onAction(key)}}>
                    <Button size="small" icon={<MoreOutlined aria-hidden="true"/>} title={moreLabel}
                            aria-label={moreLabel} aria-haspopup="menu"/>
                </Dropdown>
            </div>
            <div className={styles.commandMeta}>
                {filtered && (
                    <IconButton
                        size="small"
                        label={t('清除筛选', 'Clear filters')}
                        icon={<FilterOutlined/>}
                        onClick={clear}
                    />
                )}
                <span>
                    {t('已选', 'Selected')} {selectedCount}
                </span>
                <Button
                    size="small"
                    type="text"
                    icon={<OrderedListOutlined/>}
                    onClick={() => changeSort({key: 'queue_position', desc: false})}
                >
                    {sort.key === 'queue_position'
                        ? t('队列顺序', 'Queue order')
                        : t('按队列排序', 'Sort by queue')}
                </Button>
            </div>
            <Input
                className={styles.search}
                value={filter.search}
                onChange={(e) => changeFilter((f) => ({...f, search: e.target.value}))}
                allowClear
                prefix={<SearchOutlined/>}
                aria-label={t('搜索种子名称', 'Search torrent names')}
                placeholder={t('搜索种子名称…', 'Search torrent names…')}
            />
        </div>
    )
}
