import React, {useMemo, useState} from 'react'
import {Button, Empty, Input, Tree} from 'antd'
import {Dialog} from '../../../../components/Dialog/Dialog.jsx'
import {FileOutlined, FolderOutlined} from '@ant-design/icons'
import {rpc} from '../../../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../../../common/workspace/WorkspaceContext.jsx'
import {bytes} from '../../../../../common/format/format.js'
import {
    estimateFileVerification,
    fileTree,
    formatFileVerification
} from '../../../../../common/transfers/transferDetails.js'
import {priorities} from '../../../../../common/transfers/transferLabels.js'
import {validName} from '../../../../../common/transfers/validation.js'
import styles from './FilePanel.module.css'

export function FilePanel({d, r}) {
    const {t, ready, busy, write} = useWorkspace(),
        [renameTarget, setRenameTarget] = useState(null),
        [name, setName] = useState('')
    const tree = useMemo(() => fileTree(d.files || [], d.file_stats || []), [d])
    const verification = estimateFileVerification(d, r)
    const checked = (d.file_stats || []).flatMap((s, i) => (s.wanted ? ['f' + i] : []))
    const priorityOptions = priorities(t)
    const mutate = (key, indices) =>
        indices.length &&
        write(
            () => rpc.call('torrent_set', {ids: [r.hash_string], [key]: indices}),
            t('文件设置已更新', 'Files updated'),
        )
    const canRename = renameTarget && ready && !busy && validName(name) && name.trim() !== renameTarget.title

    async function renamePath() {
        if (!canRename) return
        const renamed = await write(
            () => rpc.call('torrent_rename_path', {ids: [r.hash_string], path: renameTarget.path, name: name.trim()}),
            t('已重命名', 'Renamed'),
        )
        if (renamed) setRenameTarget(null)
    }

    return (
        <>
            <Tree
                className={styles.fileTree}
                blockNode
                checkable
                disabled={!ready || busy}
                defaultExpandAll
                checkedKeys={checked}
                treeData={tree}
                onCheck={(_, e) => mutate(e.checked ? 'files_wanted' : 'files_unwanted', e.node.indices)}
                titleRender={(n) => (
                    <span className={styles.fileLine}>
            {n.isLeaf ? <FileOutlined/> : <FolderOutlined/>}
                        <span className={styles.fileName} title={n.path}>
              {n.title}
            </span>
            <small>
              {formatFileVerification(n, verification, t) ??
                  `${bytes(n.done)} / ${bytes(n.length)} · ${n.length ? Math.round((100 * n.done) / n.length) : 100}%`}
            </small>
            <span className={styles.fileActions}>
              <Button
                  size="small"
                  disabled={!ready || busy}
                  onClick={(event) => {
                      event.stopPropagation()
                      setRenameTarget(n)
                      setName(n.title)
                  }}
              >
                {t('重命名', 'Rename')}
              </Button>
              <span
                  className={styles.filePriority}
                  role="group"
                  aria-label={t(`${n.title}的优先级`, `Priority for ${n.title}`)}
              >
                {priorityOptions.map(([value, label]) => (
                    <Button
                        key={value}
                        size="small"
                        type={n.priority === value ? 'primary' : 'default'}
                        aria-pressed={n.priority === value}
                        disabled={!ready || busy}
                        onClick={(event) => {
                            event.stopPropagation()
                            if (n.priority !== value) mutate('priority_' + ['low', 'normal', 'high'][value + 1], n.indices)
                        }}
                    >
                        {value === 0 ? t('中', label) : label}
                    </Button>
                ))}
              </span>
            </span>
          </span>
                )}
            />
            {!tree.length && (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={
                        d.metadata_percent_complete < 1
                            ? t('正在等待种子元数据', 'Waiting for torrent metadata')
                            : t('没有文件', 'No files')
                    }
                />
            )}
            {renameTarget && (
                <Dialog
                    open
                    centered
                    title={t('重命名', 'Rename')}
                    onCancel={() => {
                        if (!busy) setRenameTarget(null)
                    }}
                    confirmLoading={busy}
                    okButtonProps={{disabled: !canRename}}
                    cancelButtonProps={{disabled: busy}}
                    onOk={renamePath}
                >
                    <p>{renameTarget.path}</p>
                    <Input
                        aria-label={t('新名称', 'New name')}
                        value={name}
                        disabled={busy}
                        onChange={(event) => setName(event.target.value)}
                        onPressEnter={(event) => {
                            if (!event.nativeEvent.isComposing) renamePath()
                        }}
                    />
                </Dialog>
            )}
        </>
    )
}
