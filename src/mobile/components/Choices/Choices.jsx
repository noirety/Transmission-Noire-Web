import React from 'react'
import {Selector} from 'antd-mobile'

export function Choices({
                            options,
                            value,
                            change,
                            columns,
                            className,
                            multiple = false,
                            disabled = false,
                            allowClear = false
                        }) {
    return (
        <Selector
            className={className}
            options={options.map(([value, label, description]) => ({value, label, description}))}
            value={multiple ? value : value === undefined ? [] : [value]}
            columns={columns}
            multiple={multiple}
            disabled={disabled}
            onChange={(next) => {
                if (multiple) change(next)
                else if (next.length || allowClear) change(next[0])
            }}
        />
    )
}
