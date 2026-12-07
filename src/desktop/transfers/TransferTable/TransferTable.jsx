import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {Button, Empty, Progress, Space, Table, Tooltip, Typography} from 'antd'
import {InboxOutlined, MoreOutlined, WarningOutlined} from '@ant-design/icons'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {bytes, dash, date, duration, ratio, speed} from '../../../common/format/format.js'
import {isVerification, transferProgress} from '../../../common/transfers/transferStatus.js'
import {useRangeSelection} from '../../../common/transfers/useRangeSelection.js'
import {persist} from '../../../common/workspace/preferences.js'
import {Status} from './Status/Status.jsx'
import {redact} from '../../../common/api/transmissionRpc.js'
import ColumnResizeHandle, {clampColumnWidth} from './ColumnResizeHandle.jsx'
import WindowedTableBody from './WindowedTableBody.jsx'
import styles from './TransferTable.module.css'

const selectionColumnWidth = 36
const indexColumnWidth = 38
const menuColumnWidth = 36
const columnWidthsPreference = 'transferColumnWidths'
const smallTableQuery = '(max-width: 699px)'
const minimumColumnWidths = {
    selection: 32,
    index: 32,
    menu: 32,
    name: 100,
    status: 60,
    percent_done: 76,
}

function ResizeHeaderCell({resize, children, ...props}) {
    return (
        <th {...props}>
            {children}
            {resize && <ColumnResizeHandle {...resize} />}
        </th>
    )
}

const tableComponents = {header: {cell: ResizeHeaderCell}}
const windowedTableComponents = {...tableComponents, body: {wrapper: WindowedTableBody}}

export default function TransferTable({
                                          rows,
                                          page,
                                          pageSize,
                                          sort,
                                          verificationFilter,
                                          setSort,
                                          selected,
                                          setSelected,
                                          showDetail,
                                          openMenu,
                                          clear,
                                          add,
                                      }) {
    const {t, lang, rows: all, aliases, ready, time, error} = useWorkspace()
    const table = useRef(null)
    const hasRows = rows.length > 0
    const pageRowCount = Math.min(pageSize, rows.length - (page - 1) * pageSize)
    const windowed = pageRowCount > 100
    const {rowEvents, setAnchor} = useRangeSelection(rows, setSelected)
    const [small, setSmall] = useState(() => window.matchMedia(smallTableQuery).matches)
    const [columnWidths, setColumnWidths] = useState(() => persist.read(columnWidthsPreference, {}))
    const saveColumnWidth = useCallback((key, width) => {
        setColumnWidths((current) => ({...current, [key]: width}))
    }, [])
    useEffect(() => {
        if (Object.keys(columnWidths).length) persist.write(columnWidthsPreference, columnWidths)
    }, [columnWidths])
    useEffect(() => {
        const query = window.matchMedia(smallTableQuery)
        const update = () => setSmall(query.matches)
        query.addEventListener('change', update)
        update()
        return () => query.removeEventListener('change', update)
    }, [])
    useLayoutEffect(() => {
        table.current?.scrollTo({top: 0})
    }, [page, pageSize, sort, windowed])
    const {columns, scrollWidth, selectionResize, fixedNameWidth} = useMemo(() => {
        const chinese = lang === 'zh'
        const spec = [
            [
                'status',
                t('状态', 'State'),
                chinese ? 74 : 104,
                (_, r) => (
                    <Space className={styles.transferStatus} size={3}>
                        <Status row={r}/>
                        {!!r.error && (
                            <Tooltip title={redact(r.error_string)}>
                                <WarningOutlined className={styles.warn}/>
                            </Tooltip>
                        )}
                    </Space>
                ),
            ],
            [
                'name',
                t('种子名称', 'Torrent name'),
                320,
                (v, r) => (
                    <div className={styles.nameCell}>
                        <button
                            title={v}
                            data-range-select
                            onClick={() => showDetail(r.hash_string)}
                        >
                            {v}
                        </button>
                        <small>{[...r.sites.map((h) => aliases[h] || h), ...r.labels].join('  ·  ') || dash}</small>
                    </div>
                ),
            ],
            ['size_when_done', t('选定大小', 'Selected size'), chinese ? 84 : 104, bytes],
            [
                'percent_done',
                verificationFilter ? t('校验进度', 'Verification progress') : t('完成进度', 'Progress'),
                verificationFilter && !chinese ? 148 : 110,
                (v, r) => {
                    const progress = transferProgress(r)
                    const verifying = isVerification(r)
                    const color = verifying ? 'var(--warning)' : r.status === 0 ? 'var(--idle)'
                        : v >= 1 ? 'var(--success)' : 'var(--download)'
                    return (
                        <div className={styles.progressCell}>
                            <Progress
                                percent={progress}
                                size="small"
                                showInfo={false}
                                aria-valuenow={progress}
                                aria-label={verifying ? t('校验进度', 'Verification progress') : t('完成进度', 'Progress')}
                                strokeColor={color}
                            />
                            <small>{progress}%</small>
                        </div>
                    )
                },
            ],
            ['seeds', t('种子数', 'Seeds'), 64, (v) => v ?? dash],
            ['leeches', t('用户数', 'Leechers'), chinese ? 64 : 80, (v) => v ?? dash],
            ['rate_download', t('下载速度', 'Download'), 88, speed],
            ['rate_upload', t('上传速度', 'Upload'), 88, speed],
            ['eta', t('剩余时间', 'ETA'), 84, (v, r) => (r.percent_done >= 1 ? dash : duration(v))],
            ['upload_ratio', t('比率', 'Ratio'), 64, ratio],
            ['downloaded_ever', t('已下载', 'Downloaded'), chinese ? 82 : 104, bytes],
            ['uploaded_ever', t('已上传', 'Uploaded'), chinese ? 82 : 88, bytes],
            ['added_date', t('添加时间', 'Added'), 144, (v) => date(v, lang)],
            [
                'download_dir',
                t('保存路径', 'Location'),
                192,
                (v) => (
                    <Typography.Text className={styles.locationCell} copyable={{text: v}}>
                        <span title={v}>{v}</span>
                    </Typography.Text>
                ),
            ],
        ]

        function resizeProps(key, title, defaultWidth) {
            const minWidth = minimumColumnWidths[key] ?? 48
            const savedWidth = columnWidths[key]
            return {
                label: t(`调整${title}列宽`, `Resize ${title} column`),
                width: Number.isFinite(savedWidth) && savedWidth > 0 ? clampColumnWidth(savedWidth, minWidth) : defaultWidth,
                minWidth,
                startEdge: key === 'menu',
                onResize: (width) => saveColumnWidth(key, width),
            }
        }

        const fixedNameWidth = Number.isFinite(columnWidths.name) && columnWidths.name > 0
        const selectionResize = resizeProps('selection', t('选择', 'selection'), selectionColumnWidth)
        const indexResize = resizeProps('index', t('序号', 'row number'), indexColumnWidth)
        const menuResize = resizeProps('menu', t('任务菜单', 'transfer menu'), menuColumnWidth)
        let scrollWidth = selectionResize.width + indexResize.width + menuResize.width
        const dataColumns = spec.map(([key, title, defaultWidth, render]) => {
            const resize = resizeProps(key, title, defaultWidth)
            scrollWidth += resize.width
            return {
                key,
                dataIndex: key,
                title:
                    key === 'leeches' ? (
                        <Tooltip title={t('Tracker 报告的下载者最大值', 'Highest leecher count reported by a tracker')}>
                            {title}
                        </Tooltip>
                    ) : (
                        title
                    ),
                // The name column takes extra room until the user sets its width.
                width: key === 'name' && !fixedNameWidth ? undefined : resize.width,
                onHeaderCell: () => ({title, resize}),
                className: key === 'status' ? styles.transferStatusColumn : undefined,
                fixed: key === 'status' && !small ? 'left' : undefined,
                sorter: true,
                sortOrder: sort.key === key ? (sort.desc ? 'descend' : 'ascend') : null,
                sortDirections: ['ascend', 'descend', 'ascend'],
                render,
            }
        })
        const columns = [
            {
                title: '#',
                key: 'index',
                width: indexResize.width,
                onHeaderCell: () => ({resize: indexResize}),
                fixed: small ? undefined : 'left',
                render: (_, r, i) => (
                    <span className={styles.rowIndex}>{String((page - 1) * pageSize + i + 1).padStart(2, '0')}</span>
                ),
            },
            ...dataColumns,
            {
                title: '',
                key: 'menu',
                fixed: 'right',
                width: menuResize.width,
                onHeaderCell: () => ({resize: menuResize}),
                className: styles.transferMenuColumn,
                render: (_, r) => (
                    <Button
                        type="text"
                        size="small"
                        aria-label={t('任务菜单', 'Transfer menu')}
                        icon={<MoreOutlined/>}
                        onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect()
                            openMenu(r, rect.left, rect.bottom)
                        }}
                    />
                ),
            },
        ]
        return {columns, scrollWidth, selectionResize, fixedNameWidth}
    }, [t, lang, aliases, small, sort, verificationFilter, page, pageSize, showDetail, openMenu, columnWidths, saveColumnWidth])
    const empty =
        !time && error
            ? t('无法连接 Transmission', 'Cannot connect to Transmission')
            : !time
                ? t('正在读取任务', 'Loading transfers')
                : all.length
                    ? t('没有匹配的任务', 'No matching transfers')
                    : t('还没有传输任务', 'No transfers yet')
    return (
        <div className={fixedNameWidth ? `${styles.tableWrap} ${styles.transferTableFixedWidths}` : styles.tableWrap}>
            <Table
                ref={table}
                className={hasRows ? undefined : styles.transferTableEmpty}
                rowKey="hash_string"
                size="small"
                columns={columns}
                components={windowed ? windowedTableComponents : tableComponents}
                dataSource={rows}
                pagination={{current: page, pageSize, position: ['none']}}
                showSorterTooltip={false}
                onChange={(_, __, s) => s.columnKey && setSort({key: s.columnKey, desc: s.order === 'descend'})}
                tableLayout="fixed"
                scroll={{x: scrollWidth}}
                rowSelection={{
                    fixed: true,
                    columnWidth: selectionResize.width,
                    columnTitle: (checkbox) => (
                        <>
                            {checkbox}
                            <ColumnResizeHandle {...selectionResize} />
                        </>
                    ),
                    selectedRowKeys: selected,
                    onChange: setSelected,
                    onCell: () => ({'data-range-select': ''}),
                    getTitleCheckboxProps: () => ({'aria-label': t('全选当前页', 'Select this page')}),
                }}
                onRow={(r) => ({
                    ...rowEvents(r.hash_string),
                    tabIndex: 0,
                    onClick: (e) => {
                        if (e.target.closest('button, a, input, label')) return
                        setSelected([r.hash_string])
                    },
                    onDoubleClick: (e) => {
                        if (!e.shiftKey) showDetail(r.hash_string)
                    },
                    onContextMenu: (e) => {
                        e.preventDefault()
                        openMenu(r, e.clientX, e.clientY)
                    },
                    onKeyDown: (e) => {
                        if (e.target !== e.currentTarget) return
                        if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
                            e.preventDefault()
                            const rect = e.currentTarget.getBoundingClientRect()
                            openMenu(r, rect.left + 32, rect.top + 20)
                        }
                        if (e.key === 'Enter') {
                            setAnchor(r.hash_string)
                            showDetail(r.hash_string)
                        }
                        if (e.key === ' ') {
                            e.preventDefault()
                            setAnchor(r.hash_string)
                            setSelected(
                                selected.includes(r.hash_string)
                                    ? selected.filter((k) => k !== r.hash_string)
                                    : [...selected, r.hash_string],
                            )
                        }
                    },
                })}
                locale={{
                    emptyText: (
                        <Empty image={<InboxOutlined/>} description={empty}>
                            {time > 0 &&
                                (all.length ? (
                                    <Button size="small" onClick={clear}>
                                        {t('清除筛选', 'Clear filters')}
                                    </Button>
                                ) : (
                                    <Button size="small" disabled={!ready} onClick={add}>
                                        {t('添加链接', 'Add links')}
                                    </Button>
                                ))}
                        </Empty>
                    ),
                }}
            />
        </div>
    )
}
