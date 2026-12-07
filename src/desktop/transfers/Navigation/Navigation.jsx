import React, {useState} from 'react'
import {Input} from 'antd'
import Icon, {
    AppstoreOutlined,
    ArrowDownOutlined,
    ArrowUpOutlined,
    ClockCircleOutlined,
    DownOutlined,
    GlobalOutlined,
    PauseCircleOutlined,
    RightOutlined,
    SearchOutlined,
    SyncOutlined,
    TagOutlined,
    WarningOutlined,
} from '@ant-design/icons'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import BrandButton from '../../../common/components/BrandButton/BrandButton.jsx'
import {statuses} from '../../../common/transfers/transferList.js'
import {unique} from '../../../common/collections.js'
import {groupNames} from '../../../common/transfers/transferLabels.js'
import styles from './Navigation.module.css'

const icons = {
    all: AppstoreOutlined,
    active: ActivityIcon,
    download: ArrowDownOutlined,
    seed: ArrowUpOutlined,
    queue: ClockCircleOutlined,
    check: SyncOutlined,
    pause: PauseCircleOutlined,
    error: WarningOutlined,
}

function ActivityIcon() {
    return (
        <Icon viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12h5l3-7 4 14 3-7h5" fill="none" stroke="currentColor" strokeWidth="1.8"
                  strokeLinecap="round" strokeLinejoin="round"/>
        </Icon>
    )
}

export default function Navigation({filter, setFilter, counts, mobileClose}) {
    const {t, rows, aliases} = useWorkspace(),
        [fold, setFold] = useState({}),
        [search, setSearch] = useState({})
    const names = groupNames(t)

    function change(group, value) {
        if (group === 'sites') {
            setFilter((prev) => ({...prev, sites: value === undefined ? [] : [value]}))
            return
        }
        setFilter((prev) => ({
            ...prev,
            [group]:
                group === 'status'
                    ? value
                    : value === undefined
                        ? []
                        : prev[group].includes(value)
                            ? prev[group].filter((s) => s !== value)
                            : [...prev[group], value],
        }))
        if (group === 'status') mobileClose?.()
    }

    function group(key, title, options) {
        return (
            <section className={styles.navGroup} key={key}>
                <button
                    className={styles.navHeading}
                    onClick={() => setFold((s) => ({...s, [key]: !s[key]}))}
                    aria-expanded={!fold[key]}
                >
                    {title}
                    {fold[key] ? <RightOutlined/> : <DownOutlined/>}
                </button>
                {!fold[key] && (
                    <>
                        {options.length > 9 && (
                            <Input
                                size="small"
                                allowClear
                                prefix={<SearchOutlined/>}
                                placeholder={t('组内检索', 'Find in group')}
                                value={search[key] || ''}
                                onChange={(e) => setSearch((s) => ({...s, [key]: e.target.value}))}
                            />
                        )}
                        {options
                            .filter((o) => !search[key] || o.label.toLowerCase().includes(search[key].toLowerCase()))
                            .map(({value, label, Icon}) => {
                                const active =
                                    key === 'status'
                                        ? filter.status === value
                                        : value === undefined
                                            ? !filter[key].length
                                            : filter[key].includes(value)
                                return (
                                    <button
                                        key={value === undefined ? '*' : JSON.stringify(value)}
                                        className={`${styles.navOption} ` + (active ? styles.active : '')}
                                        aria-pressed={active}
                                        onClick={() => change(key, value)}
                                    >
                                        <Icon/>
                                        <span title={label}>{label}</span>
                                        <small>{counts[key].get(value) || 0}</small>
                                    </button>
                                )
                            })}
                    </>
                )}
            </section>
        )
    }

    function items(key, Icon, all, none) {
        return [undefined, ...unique(rows.flatMap((row) => row[key])).sort(), null].map((value) => ({
            value,
            Icon,
            label:
                value === undefined ? all : value === null ? none : key === 'sites' ? aliases[value] || value : value,
        }))
    }

    return (
        <aside className={styles.sidebar}>
            <BrandButton className={styles.brand} label={t('刷新 Transmission 页面', 'Reload Transmission page')}/>
            <nav aria-label={t('任务筛选', 'Transfer filters')}>
                {group(
                    'status',
                    t('任务状态', 'Transfer status'),
                    statuses.map((value) => ({value, label: names[value], Icon: icons[value]})),
                )}
                {group(
                    'labels',
                    t('标签', 'Labels'),
                    items('labels', TagOutlined, t('全部标签', 'All labels'), t('未标记', 'Unlabeled')),
                )}
                {group(
                    'sites',
                    'Tracker',
                    items('sites', GlobalOutlined, t('全部站点', 'All trackers'), t('无 Tracker', 'No tracker')),
                )}
            </nav>
        </aside>
    )
}
