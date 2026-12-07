import React from 'react'
import {Button, Tooltip} from 'antd'

export function IconButton({label, icon, ...props}) {
    return (
        <Tooltip title={label}>
            <Button type="text" aria-label={label} icon={icon} {...props} />
        </Tooltip>
    )
}
