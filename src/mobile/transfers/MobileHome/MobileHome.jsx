import React, {lazy, useDeferredValue, useEffect, useMemo, useRef, useState} from 'react'
import PauseOutlined from '@ant-design/icons/es/icons/PauseOutlined'
import SyncOutlined from '@ant-design/icons/es/icons/SyncOutlined'
import {Button, InfiniteScroll, PullToRefresh, TabBar, Toast} from 'antd-mobile'
import {
    AddOutline, AppOutline, DownOutline, FilterOutline, HistogramOutline, PlayOutline, SetOutline, UpOutline
} from 'antd-mobile-icons'
import {usePreference} from '../../../common/workspace/usePreference.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {rpc} from '../../../common/api/workspaceRequests.js'
import BrandButton from '../../../common/components/BrandButton/BrandButton.jsx'
import LazyRegion from '../../../common/components/LazyRegion/LazyRegion.jsx'
import {canMove, queueActions} from '../../../common/transfers/queue.js'
import {emptyFilter, filterRows, sorted, statuses} from '../../../common/transfers/transferList.js'
import {useRangeSelection} from '../../../common/transfers/useRangeSelection.js'
import {speed} from '../../../common/format/format.js'
import {actionLabels, eligible, requiresTransferActionInput, showTransferMenuAction} from '../../../common/transfers/transferActions.js'
import {groupNames} from '../../../common/transfers/transferLabels.js'
import {confirmTransferAction, transferActionStateLabels} from '../../../common/transfers/transferResults.js'
import {NoItems} from '../../components/NoItems/NoItems.jsx'
import {Notice} from '../../components/Notice/Notice.jsx'
import {useMobileScreen} from '../../navigation/MobileNavigation.jsx'
import {TransferRow} from '../TransferRow/TransferRow.jsx'
import {Loading} from '../../components/Loading/Loading.jsx'
import styles from './MobileHome.module.css'

const Menu = lazy(() => import('../MobileMenu/MobileMenu.jsx'))
const Filters = lazy(() => import('../MobileFilters/MobileFilters.jsx'))
const Add = lazy(() => import('../MobileAdd/MobileAdd.jsx'))
const Details = lazy(() => import('../MobileDetails/MobileDetails.jsx'))
const Operations = lazy(() => import('../MobileOperations/MobileOperations.jsx'))
const Settings = lazy(() => import('../../settings/MobileSettings/MobileSettings.jsx'))
const Statistics = lazy(() => import('../../monitoring/MobileStatistics/MobileStatistics.jsx'))
const batchSize = 40
const toolbarActionIcons = {start: PlayOutline, stop: PauseOutlined, announce: SyncOutlined}

function centerStatus(button) {
    if (!button) return
    const strip = button.parentElement
    const option = button.getBoundingClientRect()
    const viewport = strip.getBoundingClientRect()
    strip.scrollBy({left: option.left - viewport.left + (option.width - viewport.width) / 2})
}

export default function MobileHome({openDesktop}) {
    const {rows, stats, ready, busy, error, refresh, write, t, lang, aliases, version} = useWorkspace()
    const [filter, setFilter] = useState(emptyFilter)
    const [sort, saveSort] = usePreference('transferSort', {key: 'name', desc: false})
    const [limit, setLimit] = useState(batchSize)
    const [selection, setSelection] = useState(null)
    const [panel, openPanel, close] = useMobileScreen('panel')
    const [menu, openMenu, closeMenu] = useMobileScreen('menu')
    const [operation, openOperation, closeOperation] = useMobileScreen('operation')
    const activeStatus = useRef(null)
    const list = useRef(null)
    const initialMagnet = useRef('')
    const search = useDeferredValue(filter.search)
    const {shown, counts} = useMemo(() => filterRows(rows, {
        ...filter,
        search
    }), [rows, filter.status, filter.sites, filter.labels, search])
    const ordered = useMemo(() => sorted(shown, sort), [shown, sort])
    const {rowEvents} = useRangeSelection(ordered, (keys) => setSelection(new Set(keys)))
    const selected = useMemo(() => shown.filter((row) => selection?.has(row.hash_string)), [shown, selection])
    const toolbarIsGlobal = selection === null
    const toolbarTargets = toolbarIsGlobal ? rows : selected
    const detail = panel?.kind === 'detail' ? rows.find((row) => row.hash_string === panel.id) : null
    const menuIds = useMemo(() => new Set(menu?.ids), [menu?.ids])
    const names = groupNames(t)
    const captions = actionLabels(t)
    useEffect(() => {
        centerStatus(activeStatus.current)
    }, [filter.status])

    useEffect(() => {
        if (!ready) return
        const url = new URL(location.href)
        const magnet = url.searchParams.get('magnet')
        if (!magnet) return
        initialMagnet.current = magnet
        url.searchParams.delete('magnet')
        history.replaceState(history.state, '', url)
        openPanel({kind: 'add', fromMagnet: true})
    }, [ready, openPanel])

    function resetList() {
        setLimit(batchSize)
        if (list.current) list.current.scrollTop = 0
    }

    function updateFilter(next) {
        setFilter((current) => ({...current, ...next}))
        setSelection((current) => current && new Set())
        resetList()
    }

    function toggle(id) {
        setSelection((current) => {
            const next = new Set(current)
            if (!next.delete(id)) next.add(id)
            return next
        })
    }

    function openActions(targets, singleSelected = false) {
        openMenu({ids: targets.map((row) => row.hash_string), singleSelected})
    }

    async function applyAction(key, targets, {global = false, fromMenu = false, singleSelected = false} = {}) {
        if (!ready || busy || !targets.length) return
        const needsInput = requiresTransferActionInput(key)
        if (!singleSelected || targets.length !== 1 || needsInput) {
            const replaceMenu = fromMenu && (!needsInput || (key === 'labels' && targets.length === 1))
            openOperation({key, ids: targets.map((row) => row.hash_string), global}, replaceMenu)
            return
        }

        if (fromMenu) closeMenu()
        let result
        const ok = await write(async () => {
            const outcomes = await confirmTransferAction(rpc, key, targets)
            result = outcomes[0]
        })
        if (ok && result) {
            const status = t(transferActionStateLabels[result.state])
            Toast.show({
                icon: result.state === 'failed' ? 'fail' : undefined,
                content: result.detail ? `${status} · ${result.detail}` : status,
            })
        }
    }

    function actionItems(targets, {global, singleSelected}) {
        const keys = global ? Object.keys(toolbarActionIcons) : [
            'start', 'stop', 'now', 'verify', 'announce', ...queueActions, 'location', 'rename', 'labels', 'uploadLimit', 'remove', 'delete',
        ]
        const ids = targets.map((row) => row.hash_string)
        const idSet = new Set(ids)
        return keys.filter((key) => (key !== 'rename' || targets.length === 1) && (key !== 'labels' || version >= 16))
            .filter((key) => global || showTransferMenuAction(key, targets))
            .map((key) => ({
                key,
                text: captions[key],
                danger: key === 'delete',
                disabled: busy || !ready || !targets.some((row) => eligible(key, row)) || (queueActions.includes(key) && !canMove(rows, idSet, key)),
                onClick: () => applyAction(key, targets, {global, fromMenu: true, singleSelected}),
            }))
    }

    const menuItems = menu?.ids ? actionItems(rows.filter((row) => menuIds.has(row.hash_string)), menu) : []
    const section = panel?.kind === 'settings' ? 'settings' : panel?.kind === 'stats' ? 'stats' : 'list'

    function switchSection(next) {
        if (next === section) return
        if (next === 'list') close()
        else openPanel({kind: next}, section !== 'list')
    }

    const mobileLoading = <Loading>{t('common.loading')}</Loading>
    return (
        <div className={styles.app}>
            <div className={styles.home}>
                <header className={styles.top}>
                    <div>
                        <h1><BrandButton className={styles.brand}
                                         label={t('library.reloadTransmissionPage')}/></h1>
                        {section === 'list' &&
                            <div className={styles.live} aria-label={t('library.liveTransferRates')}>
                                <span aria-label={t('common.download')}><DownOutline
                                    aria-hidden="true"/> {speed(stats.download_speed)}</span>
                                <span aria-label={t('common.upload')}><UpOutline
                                    aria-hidden="true"/> {speed(stats.upload_speed)}</span>
                            </div>}
                    </div>
                    {section === 'list' && <Button color="primary" className={styles.add} disabled={!ready || busy}
                                                   onClick={() => openPanel({kind: 'add'})}><AddOutline
                        aria-hidden="true"/> {t('common.add')}</Button>}
                </header>
                <div className={styles.tabContent}>
                    <div className={styles.torrentPage} hidden={section !== 'list'}>
                        <div className={styles.statusRow}>
                            <div className={styles.statusTabs} role="group"
                                 aria-label={t('library.filterByStatus')}>
                                {statuses.map((status) => {
                                    const active = filter.status === status
                                    return <button type="button" key={status} aria-pressed={active}
                                                   ref={active ? activeStatus : null}
                                                   onClick={(event) => {
                                                       if (active) centerStatus(event.currentTarget)
                                                       updateFilter({status})
                                                   }}>{names[status]} <span>{counts.status.get(status) ?? 0}</span>
                                    </button>
                                })}
                            </div>
                            <Button className={styles.filterTrigger} color="primary"
                                    fill={filter.search.trim() || filter.labels.length || filter.sites.length ? 'solid' : 'outline'}
                                    aria-label={t('filters.title')} aria-haspopup="dialog"
                                    onClick={() => openPanel({kind: 'filters'})}><FilterOutline
                                aria-hidden="true"/></Button>
                        </div>
                        <div className={styles.listHead}>
                            <div className={styles.listSummary}>
                                <span>{selection ? t('library.selectedCount', {count: selected.length})
                                    : t('library.transferCount', {shown: shown.length, total: rows.length})}</span>
                                <div className={styles.listButtons} role="group"
                                     aria-label={toolbarIsGlobal ? t('library.actionsForAllTorrents') : t('library.actionsForSelection')}>
                                    {Object.entries(toolbarActionIcons).map(([key, Icon]) => (
                                        <Button key={key} fill="none" size="small" aria-label={captions[key]}
                                                disabled={!ready || busy || !toolbarTargets.some((row) => eligible(key, row))}
                                                onClick={() => applyAction(key, toolbarTargets, {
                                                    global: toolbarIsGlobal,
                                                    singleSelected: selected.length === 1,
                                                })}>
                                            <Icon aria-hidden="true"/>
                                        </Button>
                                    ))}
                                </div>
                            </div>
                            <div className={styles.listButtons}>
                                {selection && <Button fill="none" size="small"
                                                      onClick={() => setSelection(new Set(shown.map((row) => row.hash_string)))}>{captions.all}</Button>}
                                {selection && selected.length > 0 && <Button fill="none" size="small"
                                                                             onClick={() => setSelection(new Set())}>{t('common.cancel')}</Button>}
                                <Button fill="none" size="small"
                                        onClick={() => setSelection(selection ? null : new Set())}>
                                    {selection ? t('common.done') : t('library.select')}
                                </Button>
                            </div>
                        </div>
                        {error && <Notice danger>{error} <Button size="small" fill="none"
                                                                 onClick={() => refresh(true)}>{t('common.retry')}</Button></Notice>}
                        <main className={styles.listScroll} ref={list}>
                            <PullToRefresh onRefresh={() => refresh(true)}>
                                {!ready && !error && !rows.length ? mobileLoading : ordered.length ? (
                                    <ol className={styles.transfers} role="list">
                                        {ordered.slice(0, limit).map((row, index) => <TransferRow key={row.hash_string}
                                                                                                  position={index + 1} {...{
                                            row,
                                            t,
                                            lang,
                                            aliases
                                        }}
                                                                                                  selecting={!!selection}
                                                                                                  selected={!!selection?.has(row.hash_string)}
                                                                                                  selectionEvents={rowEvents(row.hash_string)}
                                                                                                  toggle={() => toggle(row.hash_string)}
                                                                                                  open={() => openPanel({
                                                                                                      kind: 'detail',
                                                                                                      id: row.hash_string
                                                                                                  })}
                                                                                                  actions={() => openActions([row])}/>)}
                                    </ol>
                                ) : !error &&
                                    <NoItems>{rows.length ? t('library.noMatchingTorrents') : t('library.noTorrentsYet')}</NoItems>}
                                {section === 'list' && ordered.length > limit && <InfiniteScroll hasMore threshold={120}
                                                                                                 loadMore={async () => setLimit((count) => count + batchSize)}
                                                                                                 aria-hidden="true">{null}</InfiniteScroll>}
                            </PullToRefresh>
                        </main>
                        {selection && <div className={styles.selectionBar}><Button color="primary" block
                                                                                   disabled={!selected.length || busy}
                                                                                   onClick={() => openActions(selected, selected.length === 1)}>{t('library.actionsForSelectionCount', {count: selected.length})}</Button>
                        </div>}
                    </div>
                    {section !== 'list' && <LazyRegion key={section} loading={mobileLoading}>
                        {section === 'stats' ? <Statistics/> : <Settings openDesktop={openDesktop}/>}
                    </LazyRegion>}
                </div>
                <TabBar activeKey={section} safeArea onChange={switchSection}>
                    <TabBar.Item key="list" icon={<AppOutline/>} title={t('library.title')}/>
                    <TabBar.Item key="stats" icon={<HistogramOutline aria-hidden="true"/>} title={t('stats.title')}/>
                    <TabBar.Item key="settings" icon={<SetOutline/>} title={t('settings.title')}/>
                </TabBar>
            </div>
            {panel && section === 'list' &&
                <LazyRegion key={panel.kind} floating onClose={close} loading={mobileLoading}>
                    {panel.kind === 'filters' && <Filters {...{filter, counts, sort, close}} update={updateFilter}
                                                          setSort={(next) => {
                                                              saveSort(next);
                                                              resetList()
                                                          }}/>}
                    {panel.kind === 'add' &&
                        <Add close={close} initialLink={panel.fromMagnet ? initialMagnet.current : ''}/>}
                    {panel.kind === 'detail' &&
                        <Details row={detail} close={close} openActions={() => detail && openActions([detail])}/>}
                </LazyRegion>}
            {operation && <LazyRegion key={operation.key} floating onClose={closeOperation} loading={mobileLoading}>
                <Operations action={operation.key} targetIds={operation.ids} global={operation.global}
                            close={closeOperation}/>
            </LazyRegion>}
            {menu?.ids && <LazyRegion floating onClose={closeMenu}>
                <Menu title={t('actions.title')} close={closeMenu} items={menuItems} hidden={!!operation}/>
            </LazyRegion>}
        </div>
    )
}
