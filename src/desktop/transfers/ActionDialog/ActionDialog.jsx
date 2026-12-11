import React, {useId, useState} from 'react'
import {Alert, Button, Empty, Form, Select, Tag} from 'antd'
import {Dialog} from '../../components/Dialog/Dialog.jsx'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {useTransferActionAutoClose} from '../../../common/transfers/useTransferActionAutoClose.js'
import {useTransferActionResults} from '../../../common/transfers/useTransferActionResults.js'
import {Field} from '../../components/Field/Field.jsx'
import {PathPicker} from '../../components/PathPicker/PathPicker.jsx'
import TransferActionTargets from '../../../common/components/TransferActionTargets/TransferActionTargets.jsx'
import {unique} from '../../../common/collections.js'

import {actionLabels, maxUploadLimit} from '../../../common/transfers/transferActions.js'
import {validName} from '../../../common/transfers/validation.js'
import styles from './ActionDialog.module.css'

const statusColors = {
    confirmed: 'success',
    submitted: 'processing',
    verifying: 'processing',
    announce_observed: 'success',
    pending: 'warning',
    failed: 'error',
}

export default function ActionDialog({action, targets, global, close, onPresets}) {
    const uploadLimitId = useId()
    const targetListId = useId()
    const {t, rows, ready, busy} = useWorkspace(),
        first = targets[0]
    const [value, setValue] = useState(
            action === 'rename' ? first.name : action === 'location' ? first.download_dir : '',
        ),
        [move, setMove] = useState(true)
    const [uploadLimit, setUploadLimit] = useState(null)
    const [labels, setLabels] = useState(targets.length === 1 ? first.labels : []),
        [mode, setMode] = useState(targets.length === 1 ? 'replace' : 'add')
    const {affected, live, results, hasPending, submit, recheck} = useTransferActionResults(action, targets, close)
    const secondsLeft = useTransferActionAutoClose({results, targetCount: targets.length, busy, close})
    const skipped = targets.length - affected.length
    const dangerous = action === 'delete'
    const hasOptions = ['location', 'rename', 'uploadLimit', 'labels'].includes(action)
    const valid =
        !!live.length &&
        ready &&
        (action !== 'rename' || validName(value)) &&
        (action !== 'location' || !!value.trim()) &&
        (action !== 'labels' || mode === 'replace' || !!labels.length) &&
        (action !== 'uploadLimit' || (Number.isInteger(uploadLimit) && uploadLimit >= 1 && uploadLimit <= maxUploadLimit))

    const labelsText = actionLabels(t),
        title = labelsText[action]
    const submitAction = () => valid && submit({value, move, uploadLimit, labels, mode})
    return (
        <Dialog
            open
            centered
            title={title}
            width={targets.length > 1 ? 640 : 520}
            classNames={{body: styles.body}}
            onOk={submitAction}
            onCancel={busy ? undefined : close}
            confirmLoading={busy}
            okButtonProps={{danger: dangerous, disabled: !valid}}
            okText={results ? t('重试失败项', 'Retry failed transfers') : title}
            cancelText={secondsLeft ? t(`关闭（${secondsLeft} 秒）`, `Close (${secondsLeft}s)`)
                : results ? t('关闭', 'Close') : t('取消', 'Cancel')}
            footer={results ? (_, {CancelBtn, OkBtn}) => (
                <>
                    <CancelBtn/>
                    {hasPending &&
                        <Button disabled={!ready || busy} onClick={recheck}>{t('重新确认', 'Check again')}</Button>}
                    {live.length > 0 && <OkBtn/>}
                </>
            ) : undefined}
        >
            {!results && global && (
                <Alert
                    type="warning"
                    showIcon
                    message={t('此操作包括当前筛选隐藏的任务', 'This includes transfers hidden by filters')}
                />
            )}
            {!results && dangerous && (
                <Alert
                    type="error"
                    showIcon
                    message={t(
                        '服务器将删除这些任务在磁盘上的文件。共享同一文件的其他任务也可能受影响。',
                        'The server will delete these transfers’ local files. Other transfers sharing them may also be affected.',
                    )}
                />
            )}
            {!results && action === 'remove' && (
                <Alert showIcon type="info" message={t('磁盘上的文件将保留。', 'Files will remain on disk.')}/>
            )}
            <section className={styles.targetPanel} aria-labelledby={targetListId}>
                <div className={styles.targetHeader}>
                    <h2 id={targetListId}>{t('影响任务', 'Affected transfers')} {affected.length}</h2>
                    {!results && skipped > 0 && <span>{t('跳过', 'Skipped')} {skipped}</span>}
                </div>
                {affected.length ? (
                    <TransferActionTargets
                        className={styles.targets}
                        {...{action, affected, results, t}}
                        renderTarget={({row, result, status}) => (
                            <>
                                <div className={styles.targetInfo}>
                                    <span className={styles.targetName}>{row.name}</span>
                                    {dangerous && <small>{row.download_dir}</small>}
                                    {result?.detail && <small>{result.detail}</small>}
                                </div>
                                {status && (
                                    <Tag className={styles.status} color={statusColors[result.state]}>
                                        {status}
                                    </Tag>
                                )}
                            </>
                        )}
                    />
                ) : (
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={t('没有可执行此操作的任务', 'No transfers are eligible for this action')}
                    />
                )}
                {!results && <div className={styles.summaryPlaceholder} aria-hidden="true"/>}
            </section>
            {hasOptions && (!results || live.length > 0) && <Form className={styles.options} layout="vertical" disabled={busy}>
                {action === 'location' && (
                    <>
                        <PathPicker value={value} onChange={setValue} onPresets={onPresets}/>
                        <Field
                            type="select"
                            label={t('已有文件', 'Existing files')}
                            value={move}
                            options={[
                                [true, t('移动现有文件', 'Move existing files')],
                                [false, t('使用新位置已有文件', 'Use files at new location')],
                            ]}
                            onChange={setMove}
                        />
                    </>
                )}
                {action === 'rename' && (
                    <Field label={t('新根项名称', 'New root name')} value={value} onChange={setValue}/>
                )}
                {action === 'uploadLimit' && (
                    <Field
                        id={uploadLimitId}
                        type="number"
                        label={t('每个种子的上传限速', 'Upload limit per torrent')}
                        min={1}
                        max={maxUploadLimit}
                        suffix="kB/s"
                        value={uploadLimit}
                        onChange={setUploadLimit}
                        disabled={busy}
                    />
                )}
                {action === 'labels' && (
                    <>
                        <Field
                            type="select"
                            label={t('标签变更方式', 'Label operation')}
                            options={[
                                ['add', t('添加', 'Add')],
                                ['remove', t('移除', 'Remove')],
                                ['replace', t('替换全部标签', 'Replace all labels')],
                            ]}
                            value={mode}
                            onChange={setMode}
                        />
                        <Form.Item label={t('标签', 'Labels')}>
                            <Select
                                mode="tags"
                                value={labels}
                                onChange={setLabels}
                                options={unique(rows.flatMap((r) => r.labels)).map((value) => ({value}))}
                            />
                        </Form.Item>
                    </>
                )}
            </Form>}
        </Dialog>
    )
}
