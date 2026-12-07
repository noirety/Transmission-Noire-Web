import React, {useLayoutEffect, useRef, useState} from 'react'
import {Alert, Button, Form, Input, Select, Tag, Upload} from 'antd'
import {Dialog} from '../../components/Dialog/Dialog.jsx'
import {CloseOutlined, InboxOutlined} from '@ant-design/icons'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {Field} from '../../components/Field/Field.jsx'
import {PathPicker} from '../../components/PathPicker/PathPicker.jsx'
import {unique} from '../../../common/collections.js'
import {getTorrentFileEntry, getTorrentLinkEntries} from '../../../common/transfers/torrentAddBatch.js'
import {useTorrentAddBatch} from '../../../common/transfers/useTorrentAddBatch.js'
import {useTorrentAddPath} from '../../../common/transfers/useTorrentAddPath.js'
import {priorities} from '../../../common/transfers/transferLabels.js'
import styles from './AddDialog.module.css'
import formStyles from '../../components/FormLayout/FormLayout.module.css'

const statusColors = {
    sending: 'processing', added: 'success', duplicate: 'success', failed: 'error',
    add_pending: 'warning', labels_failed: 'warning', labels_pending: 'warning',
}

export default function AddDialog({kind, close, onPresets, initialLink = ''}) {
    const {session, t, rows, version} = useWorkspace()
    const [links, setLinks] = useState(initialLink),
        [files, setFiles] = useState([])
    const [path, setPath] = useTorrentAddPath(session.download_dir || '')
    const [start, setStart] = useState(!!session.start_added_torrents),
        [labels, setLabels] = useState([]),
        [priority, setPriority] = useState(0)
    const [currentFile, setCurrentFile] = useState(null)
    const currentRow = useRef(null)
    const fileMode = kind === 'file'
    const {entries: linkEntries, hasDuplicates} = getTorrentLinkEntries(links)
    const entries = fileMode ? files : linkEntries
    const {results, labelsOnly, canSubmit, working, submit, clearResult} = useTorrentAddBatch(
        entries, {path, start, priority, labels}, fileMode ? setCurrentFile : undefined,
    )
    const currentStatus = results[currentFile]?.state
    useLayoutEffect(() => {
        const row = currentRow.current
        if (!row || !currentStatus) return
        const list = row.parentElement
        const bounds = list.getBoundingClientRect()
        const {top, bottom} = row.getBoundingClientRect()
        if (top < bounds.top) list.scrollTop += top - bounds.top
        else if (bottom > bounds.bottom) list.scrollTop += bottom - bounds.bottom
    }, [currentFile, currentStatus])
    const counts = {added: 0, failed: 0, duplicate: 0, add_pending: 0, labels_failed: 0, labels_pending: 0}
    for (const item of entries) {
        const state = results[item.key]?.state
        if (state in counts) counts[state]++
    }
    const status = {
        waiting: t('未开始', 'Pending'),
        sending: t('正在提交', 'Sending'),
        added: t('添加成功', 'Added'),
        duplicate: t('已存在', 'Already exists'),
        failed: t('添加失败', 'Failed'),
        add_pending: t('添加结果待确认', 'Add unconfirmed'),
        labels_failed: t('已添加，标签未保存', 'Added, labels not saved'),
        labels_pending: t('已添加，标签待确认', 'Added, labels unconfirmed'),
    }

    return (
        <Dialog
            open
            title={
                fileMode ? t('添加 Torrent 文件', 'Add torrent files') : t('添加 Torrent 链接', 'Add torrent links')
            }
            onCancel={working ? undefined : close}
            maskClosable={!working}
            closable={!working}
            keyboard={!working}
            onOk={submit}
            confirmLoading={working}
            okText={labelsOnly ? t('重试保存标签', 'Retry saving labels') : t('添加任务', 'Add transfers')}
            cancelText={t('关闭', 'Close')}
            okButtonProps={{disabled: !canSubmit}}
            cancelButtonProps={{disabled: working}}
        >
            <Form layout="vertical" disabled={working}>
                {fileMode ? (
                    <Upload.Dragger
                        accept=".torrent"
                        multiple
                        showUploadList={false}
                        beforeUpload={(file) => {
                            const entry = getTorrentFileEntry(file)
                            setFiles((old) =>
                                old.some((item) => item.key === entry.key) ? old : [...old, entry],
                            )
                            return false
                        }}
                    >
                        <p className="ant-upload-drag-icon">
                            <InboxOutlined/>
                        </p>
                        <p>{t('拖入种子文件，或点击选择', 'Drop torrent files here or click to browse')}</p>
                    </Upload.Dragger>
                ) : (
                    <Form.Item
                        label={t('磁力链接或种子 URL（每行一条）', 'Magnet links or torrent URLs (one per line)')}
                    >
                        <Input.TextArea
                            rows={4}
                            value={links}
                            onChange={(e) => setLinks(e.target.value)}
                            placeholder="magnet:?xt=urn:btih:…"
                        />
                    </Form.Item>
                )}
                {!fileMode && hasDuplicates && (
                    <Alert type="info" message={t('重复输入已合并', 'Duplicate inputs merged')}/>
                )}
                {entries.length > 0 && (
                    <ul className={styles.addList}>
                        {entries.map((item) => {
                            const r = results[item.key]
                            const name = fileMode ? item.name : r?.name || item.name
                            return (
                                <li key={item.key} ref={item.key === currentFile ? currentRow : null}>
                  <span className={styles.truncate} title={name}>
                    {name}
                  </span>
                                    <Tag color={statusColors[r?.state]}>
                                        {status[r?.state || 'waiting']}
                                    </Tag>
                                    {fileMode && (
                                        <Button
                                            size="small"
                                            type="text"
                                            aria-label={t('移除文件', 'Remove file')}
                                            icon={<CloseOutlined/>}
                                            onClick={() => {
                                                setFiles((f) => f.filter((i) => i.key !== item.key))
                                                clearResult(item.key)
                                            }}
                                        />
                                    )}
                                    {r?.error && <small>{r.error}</small>}
                                </li>
                            )
                        })}
                    </ul>
                )}
                {entries.length > 0 && (
                    <p role="status">
                        {t(
                            `添加成功 ${counts.added} 条 · 添加失败 ${counts.failed} 条`,
                            `Added: ${counts.added} · Failed: ${counts.failed}`,
                        )}
                        {counts.duplicate > 0 &&
                            t(` · 已存在 ${counts.duplicate} 条`, ` · Already exists: ${counts.duplicate}`)}
                        {['add_pending', 'labels_failed', 'labels_pending'].filter((state) => counts[state] > 0)
                            .map((state) => ' · ' + status[state] + ' ' + counts[state]).join('')}
                    </p>
                )}
                <PathPicker value={path} onChange={setPath} onPresets={onPresets}/>
                <div className={formStyles.twoCol}>
                    {version >= 16 && (
                        <Form.Item label={t('标签', 'Labels')}>
                            <Select
                                mode="tags"
                                value={labels}
                                onChange={setLabels}
                                options={unique(rows.flatMap((r) => r.labels)).map((value) => ({value}))}
                            />
                        </Form.Item>
                    )}
                    <Field
                        type="select"
                        label={t('带宽优先级', 'Bandwidth priority')}
                        options={priorities(t)}
                        value={priority}
                        onChange={setPriority}
                    />
                </div>
                <Field
                    type="switch"
                    label={t('添加后启动', 'Start after adding')}
                    value={start}
                    onChange={setStart}
                />
            </Form>
        </Dialog>
    )
}
