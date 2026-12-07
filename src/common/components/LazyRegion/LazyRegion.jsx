import React, {Component, Suspense, useEffect, useRef} from 'react'
import {createPortal} from 'react-dom'
import {useWorkspace} from '../../workspace/WorkspaceContext.jsx'
import styles from './LazyRegion.module.css'

class RegionErrorBoundary extends Component {
    state = {failed: false}

    static getDerivedStateFromError() {
        return {failed: true}
    }

    render() {
        return this.state.failed ? this.props.errorFallback : this.props.children
    }
}

function RegionLoadError({onClose, floating}) {
    const {t, busy} = useWorkspace()
    const alert = useRef(null)
    useEffect(() => {
        if (!floating) return
        const previous = document.activeElement
        const region = alert.current
        region.focus()
        return () => {
            if (region.contains(document.activeElement) && previous?.isConnected) previous.focus()
        }
    }, [floating])
    const content = (
        <div ref={alert} tabIndex={floating ? -1 : undefined} className={styles.lazyRegionError}
             data-floating={floating || undefined}>
            <p role="alert">{t('loading.sectionFailed')}</p>
            <div>
                {onClose && <button type="button" onClick={onClose}>{t('common.close')}</button>}
                <button type="button" disabled={busy} onClick={() => window.location.reload()}>
                    {t('common.reload')}
                </button>
            </div>
        </div>
    )
    return floating ? createPortal(content, document.body) : content
}

export default function LazyRegion({children, loading = null, onClose, floating = false}) {
    return (
        <RegionErrorBoundary errorFallback={<RegionLoadError {...{onClose, floating}} />}>
            <Suspense fallback={loading}>{children}</Suspense>
        </RegionErrorBoundary>
    )
}
