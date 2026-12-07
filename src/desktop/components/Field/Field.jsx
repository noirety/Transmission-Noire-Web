import React from 'react'
import {Form, Input, InputNumber, Select, Switch} from 'antd'
import styles from './Field.module.css'

export function Field({
                          id,
                          label,
                          value,
                          onChange,
                          type = 'text',
                          disabled = false,
                          options,
                          min = 0,
                          max,
                          step = 1,
                          suffix,
                          controlOnly = false,
                      }) {
    const common = {id, value, onChange, disabled, 'aria-label': label}
    if (type === 'switch') {
        const control = <Switch size="small" checked={!!value} disabled={disabled} onChange={onChange}
                                aria-label={label}/>
        return controlOnly ? (
            control
        ) : (
            <label className={styles.switchLine}>
                <span>{label}</span>
                {control}
            </label>
        )
    }
    const control = type === 'number' ? (
        <InputNumber
            {...common}
            min={min}
            max={max}
            step={step}
            precision={step === 1 ? 0 : undefined}
            suffix={suffix}
            style={controlOnly ? undefined : {width: '100%'}}
        />
    ) : type === 'select' ? (
        <Select {...common} options={options.map(([value, label]) => ({value, label}))}/>
    ) : type === 'area' ? (
        <Input.TextArea {...common} rows={4} onChange={(e) => onChange(e.target.value)}/>
    ) : (
        <Input {...common} onChange={(e) => onChange(e.target.value)}/>
    )
    return controlOnly ? (
        control
    ) : (
        <Form.Item label={label} htmlFor={id}>
            {control}
        </Form.Item>
    )
}
