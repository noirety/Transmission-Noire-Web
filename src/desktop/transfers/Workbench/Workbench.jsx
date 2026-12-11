import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {Alert, Button, Drawer} from 'antd'
import {ReloadOutlined} from '@ant-design/icons'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {usePreference} from '../../../common/workspace/usePreference.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {canMove, queueActions} from '../../../common/transfers/queue.js'
import {emptyFilter, filterRows, sorted} from '../../../common/transfers/transferList.js'
import Navigation from '../Navigation/Navigation.jsx'
import {Footer} from '../../monitoring/Footer/Footer.jsx'
import {actionLabels, eligible, showTransferMenuAction, simpleMethods} from '../../../common/transfers/transferActions.js'
import {groupNames} from '../../../common/transfers/transferLabels.js'
import TransferTable from '../TransferTable/TransferTable.jsx'
import TransferDetails from '../TransferDetails/TransferDetails.jsx'
import WorkbenchHeader from './WorkbenchHeader/WorkbenchHeader.jsx'
import TransferToolbar from './TransferToolbar/TransferToolbar.jsx'
import TransferMenu from './TransferMenu/TransferMenu.jsx'
import WorkbenchDialogs from './WorkbenchDialogs/WorkbenchDialogs.jsx'
import styles from './Workbench.module.css'

const pageSizeOptions = [10, 20, 50, 100, 500]
const defaultPageSize = 50

export default function Workbench({openMobile}) {
    const {
        rows,
        t,
        ready,
        error,
        refresh,
        busy,
        write,
        session,
        version,
    } = useWorkspace()
    const [sort, setSort] = usePreference('transferSort', {key: 'name', desc: false})
    const [filter, setFilter] = useState(emptyFilter),
        [selection, setSelection] = useState([])
    const [page, setPage] = useState(1)
    const [savedPageSize, setPageSize] = usePreference('transferPageSize', defaultPageSize)
    const pageSize = pageSizeOptions.includes(savedPageSize) ? savedPageSize : defaultPageSize
    const [focus, setFocus] = useState(null),
        [detailsOpen, setDetailsOpen] = useState(false),
        [menu, setMenu] = useState(null),
        [dialog, setDialog] = useState(null)
    const [navOpen, setNavOpen] = useState(false),
        [full, setFull] = useState(false),
        [fallback, setFallback] = useState(false)
    const magnetUsed = useRef(false)
    const {shown, counts: filteredCounts} = useMemo(() => filterRows(rows, filter), [rows, filter])
    const {counts: allCounts} = useMemo(() => filterRows(rows, emptyFilter), [rows])
    const ordered = useMemo(() => sorted(shown, sort), [shown, sort])
    const currentPage = Math.min(page, Math.max(1, Math.ceil(ordered.length / pageSize)))
    if (page !== currentPage) setPage(currentPage)
    const visible = useMemo(() => new Set(shown.map((r) => r.hash_string)), [shown])
    const selected = useMemo(() => selection.filter((id) => visible.has(id)), [selection, visible])
    useEffect(() => {
        if (selected.length !== selection.length) setSelection(selected)
    }, [selected, selection])
    useEffect(() => {
        if (focus && ready && !rows.some((r) => r.hash_string === focus)) setFocus(null)
    }, [focus, ready, rows])
    const selectedSet = useMemo(() => new Set(selected), [selected]),
        targets = useMemo(() => rows.filter((r) => selectedSet.has(r.hash_string)), [rows, selectedSet])
    const detail = targets.length === 1 ? targets[0] : targets.find((r) => r.hash_string === focus)
    const queueMoves = useMemo(() => {
        const up = canMove(rows, selectedSet, 'up')
        const down = canMove(rows, selectedSet, 'down')
        return {up, top: up, down, bottom: down}
    }, [rows, selectedSet])

    function changeFilter(next) {
        const nextFilter = typeof next === 'function' ? next(filter) : next
        if (nextFilter.status !== filter.status) {
            setSelection([])
            setFocus(null)
            setDetailsOpen(false)
        }
        setFilter(nextFilter)
        setPage(1)
    }

    function changeSort(next) {
        setSort(next)
        setPage(1)
    }

    function changePage(nextPage, nextPageSize) {
        setPage(nextPageSize === pageSize ? nextPage : 1)
        if (nextPageSize !== pageSize) setPageSize(nextPageSize)
    }

    const clear = () => changeFilter(emptyFilter)
    const close = useCallback(() => setDialog(null), [])
    const closeMenu = useCallback(() => setMenu(null), [])
    const labels = actionLabels(t),
        names = groupNames(t)
    const filtered =
        filter.status !== 'all' || filter.labels.length > 0 || filter.sites.length > 0 || !!filter.search
    const showDetail = useCallback((id) => {
        setSelection([id])
        setFocus(id)
        setDetailsOpen(true)
    }, [])
    const openMenu = useCallback(
        (row, x, y) => {
            const ids = selectedSet.has(row.hash_string) ? selected : [row.hash_string]
            setSelection(ids)
            setMenu({ids, x, y})
        },
        [selectedSet, selected],
    )
    useEffect(() => {
        const change = () => setFull(!!document.fullscreenElement),
            esc = (e) => {
                if (e.key === 'Escape') setFallback(false)
            }
        document.addEventListener('fullscreenchange', change)
        window.addEventListener('keydown', esc)
        return () => {
            document.removeEventListener('fullscreenchange', change)
            window.removeEventListener('keydown', esc)
        }
    }, [])
    useEffect(() => {
        const magnet = new URLSearchParams(location.search).get('magnet')
        if (ready && magnet && !magnetUsed.current) {
            magnetUsed.current = true
            setDialog({kind: 'link', initialLink: magnet})
            const url = new URL(location.href)
            url.searchParams.delete('magnet')
            history.replaceState(null, '', url)
        }
    }, [ready])

    async function toggleFull() {
        if (fallback) {
            setFallback(false)
            return
        }
        try {
            if (document.fullscreenElement) await document.exitFullscreen()
            else await document.documentElement.requestFullscreen()
        } catch {
            setFallback(true)
        }
    }

    function scopeFor(key, toolbar) {
        return toolbar && !selected.length && ['start', 'stop', 'announce'].includes(key) ? rows : targets
    }

    function enabled(key, list) {
        if (!ready || busy || !list.length) return false
        if (queueActions.includes(key)) return queueMoves[key]
        if (key === 'rename') return list.length === 1
        if (key === 'labels') return version >= 16
        return list.some((r) => eligible(key, r))
    }

    async function act(key, toolbar = false) {
        setMenu(null)
        if (key === 'all') {
            setSelection(ordered.map((r) => r.hash_string))
            return
        }
        if (key === 'none') {
            setSelection([])
            return
        }
        const list = scopeFor(key, toolbar)
        if (!enabled(key, list)) return
        const global = toolbar && !selected.length && ['stop', 'start'].includes(key)
        if (global || list.length > 1 || !(key in simpleMethods)) {
            setDialog({kind: 'action', action: key, targets: list, global})
            return
        }
        const ids = list.filter((r) => eligible(key, r)).map((r) => r.hash_string)
        const skip = list.length - ids.length
        const text =
            queueActions.includes(key)
                ? t('队列已调整', 'Queue adjusted')
                : key === 'announce'
                    ? t('已请求汇报', 'Announce requested')
                    : t('操作已提交', 'Action submitted')
        await write(
            () => rpc.call(simpleMethods[key], {ids}),
            text + (skip ? ' · ' + t('跳过', 'Skipped') + ' ' + skip : ''),
        )
    }

    function menuItem(key) {
        return {
            key,
            label: labels[key],
            danger: key === 'delete',
            disabled: key === 'all' ? !shown.length : key === 'none' ? !selected.length : !enabled(key, targets),
        }
    }

    const menuItems = [
        ...['start', 'now', 'stop'].filter((key) => showTransferMenuAction(key, targets)).map(menuItem),
        {key: 'queue', label: labels.queue, children: queueActions.map(menuItem)},
        {type: 'divider'},
        ...['verify', 'location', 'rename', 'labels', 'uploadLimit', 'announce'].map(menuItem),
        {type: 'divider'},
        ...['remove', 'delete'].map(menuItem),
        {type: 'divider'},
        ...['all', 'none'].map(menuItem),
    ]
    const nav = (
        <Navigation filter={filter} setFilter={changeFilter} counts={{...allCounts, sites: filteredCounts.sites}}
                    mobileClose={() => setNavOpen(false)}/>
    )
    return (
        <div className={fallback ? `${styles.shell} ${styles.expanded}` : styles.shell}>
            <div className={styles.desktopNav}>{nav}</div>
            <div className={styles.workspace}>
                <WorkbenchHeader {...{openMobile, setDialog, toggleFull}} fullscreen={full || fallback}
                                 openFilters={() => setNavOpen(true)}/>
                <main>
                    {error && (
                        <Alert
                            showIcon
                            type="warning"
                            message={t('无法更新服务器数据', 'Could not refresh server data') + ' · ' + error}
                            action={
                                <Button size="small" icon={<ReloadOutlined/>} onClick={() => refresh(true)}>
                                    {t('重试', 'Retry')}
                                </Button>
                            }
                        />
                    )}
                    <section className={styles.transfers}>
                        <TransferToolbar {...{filter, filtered, sort, labels, clear, changeSort, changeFilter}}
                                         name={names[filter.status]} shownCount={shown.length}
                                         selectedCount={selected.length}
                                         canAct={(key) => enabled(key, scopeFor(key, true))}
                                         onAction={(key) => act(key, true)}/>
                        <TransferTable
                            rows={ordered}
                            page={currentPage}
                            pageSize={pageSize}
                            sort={sort}
                            verificationFilter={filter.status === 'check'}
                            setSort={changeSort}
                            selected={selected}
                            setSelected={setSelection}
                            showDetail={showDetail}
                            openMenu={openMenu}
                            clear={clear}
                            add={() => setDialog({kind: 'link'})}
                        />
                        <TransferDetails
                            row={detail}
                            expanded={detailsOpen}
                            setExpanded={setDetailsOpen}
                            page={currentPage}
                            pageSize={pageSize}
                            pageSizeOptions={pageSizeOptions}
                            total={ordered.length}
                            changePage={changePage}
                        />
                    </section>
                </main>
            </div>
            <Footer
                openLimits={() => setDialog({kind: 'limits'})}
                toggleAlt={() =>
                    write(
                        () => rpc.call('session_set', {alt_speed_enabled: !session.alt_speed_enabled}),
                        t('临时限速已更新', 'Alternative limits updated'),
                    )
                }
            />
            <Drawer
                open={navOpen}
                width={245}
                placement="left"
                onClose={() => setNavOpen(false)}
                closable={false}
                styles={{body: {padding: 0}}}
            >
                {nav}
            </Drawer>
            {menu && <TransferMenu menu={menu} items={menuItems} act={act} close={closeMenu}/>}
            <WorkbenchDialogs dialog={dialog} close={close}/>
        </div>
    )
}
