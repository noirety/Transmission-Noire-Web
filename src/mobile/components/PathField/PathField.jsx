import React, {useEffect, useId, useState} from 'react'
import {Input} from 'antd-mobile'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {bytes} from '../../../common/format/format.js'
import {downloadPathOptions} from '../../../common/settings/locationPreferences.js'
import fieldStyles from '../Field/Field.module.css'
import {FieldDropdown} from '../FieldDropdown/FieldDropdown.jsx'

export function PathField({value, change, disabled, openPresets}) {
    const {presets, session, t} = useWorkspace()
    const id = useId()
    const [space, setSpace] = useState(null)
    const path = value.trim()
    useEffect(() => {
        if (!path) return
        let live = true
        const timer = setTimeout(async () => {
            try {
                const result = await rpc.call('free_space', {path})
                if (live) setSpace({path, size: result.size_bytes})
            } catch {
                if (live) setSpace(null)
            }
        }, 350)
        return () => {
            live = false
            clearTimeout(timer)
        }
    }, [path])
    const options = downloadPathOptions(session.download_dir, presets).map(({value, isDefault}) => ({
        value, label: value, muted: isDefault,
    }))
    const action = openPresets ? {label: t('paths.manageLocationPresets'), onClick: openPresets} : undefined
    const size = space?.path === path ? space.size : undefined

    return (
        <div className={fieldStyles.field}>
            <label htmlFor={id}>{t('paths.serverDownloadDirectory')}</label>
            <FieldDropdown label={t('paths.chooseDirectory')} value={value} options={options} onSelect={change}
                           disabled={disabled} action={action}>
                <Input id={id} value={value} onChange={change} disabled={disabled}/>
            </FieldDropdown>
            <small>{Number.isFinite(size) && size >= 0 ? t('paths.freeSpaceValue', {size: bytes(size)})
                : t('paths.freeSpace')}</small>
        </div>
    )
}
