import React, {lazy, useState} from 'react'
import {Button, DotLoading} from 'antd-mobile'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {useTransferActionAutoClose} from '../../../common/transfers/useTransferActionAutoClose.js'
import {useTransferActionResults} from '../../../common/transfers/useTransferActionResults.js'
import LazyRegion from '../../../common/components/LazyRegion/LazyRegion.jsx'
import TransferActionTargets from '../../../common/components/TransferActionTargets/TransferActionTargets.jsx'
import {canMove, queueActions} from '../../../common/transfers/queue.js'
import {unique} from '../../../common/collections.js'
import {actionLabels, maxUploadLimit, requiresTransferActionInput} from '../../../common/transfers/transferActions.js'
import {validName} from '../../../common/transfers/validation.js'
import {Choices} from '../../components/Choices/Choices.jsx'
import {Field} from '../../components/Field/Field.jsx'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import {Notice} from '../../components/Notice/Notice.jsx'
import {PathField} from '../../components/PathField/PathField.jsx'
import {useMobileScreen} from '../../navigation/MobileNavigation.jsx'
import formStyles from '../../components/FormLayout/FormLayout.module.css'
import styles from './MobileOperations.module.css'

const Presets = lazy(() => import('../../settings/Presets/Presets.jsx'))
export default function MobileOperations({action, targetIds, global, close}) {
    const {t, rows, ready, busy} = useWorkspace()
    const [targets] = useState(() => {
        const idSet = new Set(targetIds)
        return rows.filter((row) => idSet.has(row.hash_string))
    })
    const {affected, live, results, hasPending, submit, recheck} = useTransferActionResults(action, targets, close)
    const secondsLeft = useTransferActionAutoClose({results, targetCount: targetIds.length, busy, close})
    const first = targets[0]
    const [value, setValue] = useState(action === 'rename' ? first?.name || '' : first?.download_dir || '')
    const [move, setMove] = useState(true)
    const [uploadLimit, setUploadLimit] = useState(null)
    const [labelText, setLabelText] = useState(targets.length === 1 ? first.labels.join('\n') : '')
    const [mode, setMode] = useState(targets.length === 1 ? 'replace' : 'add')
    const [presets, showPresets, closePresets] = useMobileScreen('operationPresets')
    const [expanded, setExpanded] = useState(false)
    const labels = unique(labelText.split(/\r?\n/).map((label) => label.trim()).filter(Boolean))
    const dangerous = action === 'delete'
    const valid = ready && live.length > 0 &&
        (!queueActions.includes(action) || canMove(rows, new Set(live.map((row) => row.hash_string)), action)) &&
        (action !== 'rename' || (live.length === 1 && validName(value))) &&
        (action !== 'location' || !!value.trim()) &&
        (action !== 'labels' || mode === 'replace' || labels.length > 0) &&
        (action !== 'uploadLimit' || (Number.isInteger(uploadLimit) && uploadLimit >= 1 && uploadLimit <= maxUploadLimit))
    const title = actionLabels(t)[action]
    const submitAction = () => valid && submit({value, move, uploadLimit, labels, mode})
    const hasForm = !results || live.length > 0
    const singleEdit = targetIds.length === 1 && affected.length === 1 && requiresTransferActionInput(action)
    return (
        <>
            <MobilePage
                busy={busy}
                title={title}
                close={close}
                closeText={secondsLeft ? t('actions.closeCountdown', {seconds: secondsLeft}) : undefined}
                footer={
                    <div className={formStyles.inline}>
                        {hasPending && <Button block fill="outline" disabled={!ready || busy}
                                               onClick={recheck}>{t('actions.checkAgain')}</Button>}
                        {hasForm &&
                            <Button block color={dangerous ? 'danger' : 'primary'} loading={busy} disabled={!valid || busy}
                                    onClick={submitAction}>{results ? t('actions.retryFailedTransfers') : title}</Button>}
                    </div>
                }
            >
                <div className={formStyles.form}>
                    {!results && global &&
                        <Notice>{t('actions.notice.includesHidden')}</Notice>}
                    {!results && dangerous && <Notice
                        danger>{t('actions.notice.deleteFiles')}</Notice>}
                    {!results && action === 'remove' &&
                        <Notice>{t('actions.notice.keepFiles')}</Notice>}
                    <section className={formStyles.stack}>
                        {singleEdit ? null : (
                            <h3>{t('actions.affectedCount', {count: affected.length})}
                                {!results && targetIds.length > affected.length &&
                                    <small> · {t('actions.skippedCount', {count: targetIds.length - affected.length})}</small>}
                            </h3>
                        )}
                        <TransferActionTargets className={styles.targets} limit={expanded ? undefined : 5}
                                               {...{action, affected, results, t}}>
                            {affected.length > 5 &&
                                <Button fill="none" size="small" onClick={() => setExpanded(!expanded)}>
                                    {expanded ? t('actions.showFewer') : t('actions.showAllAffectedTorrents')}
                                </Button>}
                        </TransferActionTargets>
                    </section>
                    {hasForm && action === 'location' && <>
                        <PathField value={value} change={setValue} disabled={busy}
                                   openPresets={() => showPresets(true)}/>
                        <Field label={t('actions.moveExistingFiles')} type="switch" value={move}
                               onChange={setMove} disabled={busy}/>
                    </>}
                    {hasForm && action === 'rename' &&
                        <Field label={t('actions.newRootName')} value={value} onChange={setValue}
                               disabled={busy}/>}
                    {hasForm && action === 'uploadLimit' &&
                        <Field type="number" label={t('actions.uploadLimitKbps')}
                               min={1} max={maxUploadLimit} value={uploadLimit} onChange={setUploadLimit}
                               disabled={busy}/>}
                    {hasForm && action === 'labels' && <>
                        <Choices value={mode} change={setMode} disabled={busy}
                                 options={[['add', t('common.add')], ['remove', t('common.remove')], ['replace', t('actions.replaceAll')]]}/>
                        <Field label={t('common.labelsOnePerLine')} type="area" value={labelText}
                               onChange={setLabelText} disabled={busy}/>
                    </>}
                </div>
            </MobilePage>
            {presets && <LazyRegion floating onClose={closePresets} loading={<DotLoading/>}>
                <Presets close={closePresets}/>
            </LazyRegion>}
        </>
    )
}
