import React, {useEffect, useId, useRef} from 'react'
import {Button, NavBar, Popup} from 'antd-mobile'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import styles from './MobilePage.module.css'

export function MobilePage({title, children, close, closeText, footer, className, busy = false}) {
    const {t, busy: writing} = useWorkspace()
    const blocked = busy || writing
    const titleId = useId()
    const dialog = useRef(null)
    useEffect(() => {
        const trigger = document.activeElement
        dialog.current?.focus()
        return () => {
            if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
        }
    }, [])
    return (
        <Popup
            visible
            position="bottom"
            style={{touchAction: 'auto'}}
            closeOnMaskClick={!blocked}
            onClose={blocked ? undefined : close}
            bodyClassName={styles.popup}
        >
            <section data-mobile-page ref={dialog} tabIndex={-1}
                     className={className ? `${styles.page} ` + className : styles.page}
                     role="dialog" aria-modal="true" aria-labelledby={titleId}
                     onKeyDown={(event) => {
                         if (event.key !== 'Escape') return
                         event.stopPropagation()
                         if (!blocked) close()
                     }}>
                <NavBar back={null} right={<Button fill="none" disabled={blocked} onClick={close}>
                    {closeText ?? t('common.close')}
                </Button>}>
                    <span id={titleId}>{title}</span>
                </NavBar>
                <div data-page-scroll className={styles.pageScroll}>{children}</div>
                {footer && <div className={styles.pageFooter}>{footer}</div>}
            </section>
        </Popup>
    )
}
