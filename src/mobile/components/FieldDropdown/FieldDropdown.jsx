import React, {useId, useLayoutEffect, useRef, useState} from 'react'
import {Button, Popover} from 'antd-mobile'
import {DownOutline} from 'antd-mobile-icons'
import fieldStyles from '../Field/Field.module.css'
import styles from './FieldDropdown.module.css'

export function FieldDropdown({labelId, label, value, options, onSelect, disabled, action, children}) {
    const control = useRef(null)
    const trigger = useRef(null)
    const valueId = useId()
    const [open, setOpen] = useState(false)
    const [popupWidth, setPopupWidth] = useState()
    const visible = open && !disabled
    useLayoutEffect(() => {
        if (!visible) return
        const element = control.current
        const syncWidth = () => setPopupWidth(element.getBoundingClientRect().width)
        syncWidth()
        const observer = new ResizeObserver(syncWidth)
        observer.observe(element)
        return () => observer.disconnect()
    }, [visible])

    function close() {
        setOpen(false)
        trigger.current?.nativeElement?.focus()
    }

    const selectedLabel = options.find((option) => option.value === value)?.label
    const choices = (
        <div className={styles.choices} role="group" aria-label={label}>
            {options.map(({value: option, label: text, muted}) => (
                <Button key={option} block fill="none" className={muted ? styles.muted : undefined}
                        aria-pressed={option === value} onClick={() => {
                            onSelect(option)
                            close()
                        }}>{text}</Button>
            ))}
            {action ? (
                <Button block fill="none" color="primary" onClick={() => {
                    setOpen(false)
                    action.onClick()
                }}>{action.label}</Button>
            ) : null}
        </div>
    )

    return (
        <div ref={control} className={styles.control} onKeyDown={(event) => {
            if (!visible || event.key !== 'Escape') return
            event.stopPropagation()
            close()
        }}>
            {children}
            {options.length > 0 || action ? (
                <Popover trigger="click" placement="bottom-end" className={styles.dropdown}
                         style={{width: popupWidth}} visible={visible} onVisibleChange={setOpen}
                         destroyOnHide content={choices}>
                    <Button ref={trigger} fill="none" disabled={disabled}
                            className={children ? styles.arrow : `${fieldStyles.dropdownControl} ${styles.select}`}
                            aria-label={children ? label : undefined}
                            aria-labelledby={labelId ? `${labelId} ${valueId}` : undefined}
                            aria-expanded={!!visible}>
                        {children ? null : <span id={valueId}>{selectedLabel}</span>}
                        <DownOutline aria-hidden="true"/>
                    </Button>
                </Popover>
            ) : null}
        </div>
    )
}
