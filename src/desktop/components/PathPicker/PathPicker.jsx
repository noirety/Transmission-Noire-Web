import React, {useEffect, useState} from 'react'
import {AutoComplete, Button, Form} from 'antd'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {bytes} from '../../../common/format/format.js'
import {downloadPathOptions} from '../../../common/settings/locationPreferences.js'

export function PathPicker({value, onChange, onPresets}) {
    const {presets, session, t} = useWorkspace(),
        [open, setOpen] = useState(false),
        [free, setFree] = useState(null)
    useEffect(() => {
        let active = true
        setFree(null)
        const timer = setTimeout(() => {
            if (value?.trim())
                rpc
                    .call('free_space', {path: value.trim()})
                    .then((v) => active && setFree(v.size_bytes))
                    .catch(() => {
                    })
        }, 350)
        return () => {
            active = false
            clearTimeout(timer)
        }
    }, [value])
    const options = downloadPathOptions(session.download_dir, presets)
    const manage = onPresets && (
        <Button type="link" size="small" onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                    setOpen(false)
                    onPresets()
                }}>
            {t('paths.manageLocationPresets')}
        </Button>
    )
    return (
        <Form.Item
            label={t('paths.serverDownloadDirectory')}
            extra={t('paths.freeSpaceValue', {size: bytes(free)})}
        >
            <AutoComplete
                aria-label={t('paths.serverDownloadDirectory')}
                value={value}
                onChange={onChange}
                open={open}
                onOpenChange={setOpen}
                onFocus={() => setOpen(true)}
                options={options}
                popupMatchSelectWidth
                optionRender={({data: {value: path, isDefault}}) => isDefault
                    ? <span style={{color: 'var(--theme-muted)'}}>{path}</span> : path}
                onSelect={() => setOpen(false)}
                onInputKeyDown={(e) => {
                    if (open && e.key === 'Escape') {
                        e.preventDefault()
                        e.stopPropagation()
                        setOpen(false)
                    }
                }}
                notFoundContent={manage}
                popupRender={manage && options.length ? (menu) => <>{menu}{manage}</> : undefined}
            />
        </Form.Item>
    )
}
