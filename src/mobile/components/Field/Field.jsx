import React, {useId} from 'react'
import {Input, Switch, TextArea} from 'antd-mobile'
import {FieldDropdown} from '../FieldDropdown/FieldDropdown.jsx'
import styles from './Field.module.css'

export function Field({label, value, onChange, type = 'text', options, disabled, min = 0, max, step = 1, hint, rows = 4}) {
    const id = useId()
    if (type === 'switch') {
        return (
            <div data-switch-field className={styles.switch}>
                <span id={id}>{label}</span>
                <Switch checked={!!value} disabled={disabled} onChange={onChange} aria-labelledby={id}/>
            </div>
        )
    }
    const text = value ?? ''
    return (
        <div className={styles.field}>
            {type === 'dropdown' ? <span id={id} className={styles.fieldLabel}>{label}</span> : <label htmlFor={id}>{label}</label>}
            {type === 'dropdown' ? (
                <FieldDropdown labelId={id} label={label} value={value} disabled={disabled} onSelect={onChange}
                               options={options.map(([value, label]) => ({value, label}))}/>
            ) : type === 'select' ? (
                <select id={id} value={text} disabled={disabled} onChange={(e) => {
                    const next = options.find(([option]) => String(option) === e.target.value)
                    if (next) onChange(next[0])
                }}>
                    {options.map(([option, name]) => <option key={String(option)}
                                                             value={String(option)}>{name}</option>)}
                </select>
            ) : type === 'number' ? (
                <input id={id} type="number" inputMode={step === 1 ? 'numeric' : 'decimal'} min={min} max={max}
                       step={step}
                       value={text} disabled={disabled}
                       onChange={(e) => onChange(e.target.value === '' ? null : e.target.valueAsNumber)}/>
            ) : type === 'area' ? (
                <TextArea id={id} value={text} disabled={disabled} onChange={onChange} rows={rows}/>
            ) : (
                <Input id={id} value={text} disabled={disabled} onChange={onChange}/>
            )}
            {hint && <small>{hint}</small>}
        </div>
    )
}
