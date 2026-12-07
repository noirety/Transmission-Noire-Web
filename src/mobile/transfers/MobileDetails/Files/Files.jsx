import React, {useMemo, useState} from 'react'
import {Button, List, Tag} from 'antd-mobile'
import {rpc} from '../../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../../common/workspace/WorkspaceContext.jsx'
import {bytes} from '../../../../common/format/format.js'
import {
    estimateFileVerification,
    fileTree,
    formatFileVerification
} from '../../../../common/transfers/transferDetails.js'
import {priorities} from '../../../../common/transfers/transferLabels.js'
import {validName} from '../../../../common/transfers/validation.js'
import {Choices} from '../../../components/Choices/Choices.jsx'
import {Field} from '../../../components/Field/Field.jsx'
import {MobilePage} from '../../../components/MobilePage/MobilePage.jsx'
import {NoItems} from '../../../components/NoItems/NoItems.jsx'
import {useMobileScreen} from '../../../navigation/MobileNavigation.jsx'
import styles from './Files.module.css'
import listStyles from '../../../components/DataList/DataList.module.css'
import formStyles from '../../../components/FormLayout/FormLayout.module.css'

export function Files({data, row, folder, setFolder}) {
    const {t, ready, busy, write} = useWorkspace()
    const [open, openFileAction, closeFileAction] = useMobileScreen('fileAction')
    const [draft, setDraft] = useState(null)
    const [limit, setLimit] = useState(40)
    const stats = data.file_stats || []
    const files = useMemo(() => fileTree(data.files || [], data.file_stats || []), [data])
    const verification = estimateFileVerification(data, row)
    const enabled = ready && !busy
    let current = files
    let parent
    let currentPath = ''
    for (const part of (open?.folder ?? folder).split('/').filter(Boolean)) {
        const node = current.find((entry) => !entry.isLeaf && entry.title === part)
        if (!node) break
        parent = node
        current = node.children
        currentPath = node.path
    }
    const nodes = parent ? [parent, ...current] : current
    const target = nodes.find((node) => node.path === open?.path)
    const name = draft ?? target?.title ?? ''

    function navigate(path) {
        setFolder(path)
        setLimit(40)
    }

    async function change(key) {
        if (!enabled || !target?.indices.length) return
        if (await write(
            () => rpc.call('torrent_set', {ids: [row.hash_string], [key]: target.indices}),
            t('files.filesUpdated'),
        )) closeFileAction()
    }

    async function rename() {
        if (!enabled || !target || !validName(name) || name.trim() === target.title) return
        if (await write(() => rpc.call('torrent_rename_path', {
            ids: [row.hash_string], path: target.path, name: name.trim(),
        }), t('files.renamed'))) {
            if (target.path === currentPath) navigate(currentPath.split('/').slice(0, -1).join('/'))
            closeFileAction()
        }
    }

    const openFile = (node) => {
        setDraft(null)
        openFileAction({path: node.path, folder: currentPath})
    }
    return (
        <>
            {!files.length && <NoItems>{data.metadata_percent_complete < 1
                ? t('files.waitingForTorrentMetadata') : t('files.noFiles')}</NoItems>}
            {parent && <div className={styles.filePath}>
                <Button fill="outline" size="small"
                        onClick={() => navigate(currentPath.split('/').slice(0, -1).join('/'))}>{t('files.parentFolder')}</Button>
                <span>{currentPath}</span>
                <Button fill="none" size="small"
                        onClick={() => openFile(parent)}>{t('files.folderActions')}</Button>
            </div>}
            <List mode="card" className={listStyles.dataList}>
                {current.slice(0, limit).map((node) => (
                    <List.Item key={node.path} onClick={() => node.isLeaf ? openFile(node) : navigate(node.path)}
                               description={formatFileVerification(node, verification, t) ?? bytes(node.done) + ' / ' + bytes(node.length)}
                               extra={node.isLeaf &&
                                   <Tag color={stats[node.indices[0]]?.wanted ? 'success' : 'default'}>
                                       {stats[node.indices[0]]?.wanted ? t('files.wanted') : t('files.skipped')}
                                   </Tag>}>
                        {node.title}
                    </List.Item>
                ))}
            </List>
            {current.length > limit && <div>
                <Button fill="outline" block onClick={() => setLimit(limit + 40)}>{t('common.showMore')}</Button>
            </div>}
            {open && <MobilePage title={t('files.fileActions')} close={closeFileAction} busy={busy}
                                 footer={<Button block color="primary"
                                                 disabled={!enabled || !target || !validName(name) || name.trim() === target.title}
                                                 onClick={rename}>{t('common.rename')}</Button>}>
                {target ? <div className={formStyles.form}>
                    <p>{target.path}</p>
                    <div className={formStyles.inline}>
                        <Button disabled={!enabled || target.indices.every((index) => stats[index]?.wanted)}
                                onClick={() => change('files_wanted')}>{t('common.download')}</Button>
                        <Button disabled={!enabled || target.indices.every((index) => !stats[index]?.wanted)}
                                onClick={() => change('files_unwanted')}>{t('files.skip')}</Button>
                    </div>
                    <section className={formStyles.stack}>
                        <h3>{t('files.filePriority')}</h3>
                        <Choices options={priorities(t)} value={target.priority} disabled={!enabled}
                                 change={(value) => {
                                     if (value !== target.priority) change('priority_' + ['low', 'normal', 'high'][value + 1])
                                 }}/>
                    </section>
                    <Field label={t('files.newName')} value={name} onChange={setDraft} disabled={!enabled}/>
                </div> : <NoItems>{t('files.fileOrFolderHasChanged')}</NoItems>}
            </MobilePage>}
        </>
    )
}
