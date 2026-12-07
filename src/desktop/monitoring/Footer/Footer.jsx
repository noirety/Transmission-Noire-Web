import React from 'react'
import {Button} from 'antd'
import {ArrowDownOutlined, ArrowUpOutlined, DashboardOutlined, ThunderboltOutlined} from '@ant-design/icons'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {bytes, speed} from '../../../common/format/format.js'
import styles from './Footer.module.css'

export function Footer({openLimits, toggleAlt}) {
    const {t, stats, session, free, busy, ready, time} = useWorkspace()
    const connection = ready
        ? t('已连接', 'Connected')
        : time
            ? t('重新连接中', 'Reconnecting')
            : t('等待连接', 'Awaiting connection')
    const metric = (label, value, title) => (
        <div className={styles.footerMetric}>
            <dt>{label}</dt>
            <dd title={title}>{value}</dd>
        </div>
    )

    function rateLimit(dir) {
        const alt = session.alt_speed_enabled
        const cap = alt
            ? session['alt_speed_' + dir]
            : session['speed_limit_' + dir + '_enabled']
                ? session['speed_limit_' + dir]
                : null
        return cap == null ? '' : `(${alt ? t('临时限 ', 'alt ') : t('限 ', 'limit ')}${speed(cap * 1000)})`
    }

    return (
        <footer className={styles.statusBar}>
            <div className={styles.footerInfo}>
                <dl className={`${styles.footerGroup} ${styles.footerMetrics}`} title={connection}>
                    {metric(
                        t('服务器版本', 'Server version'),
                        <>
              <span
                  className={styles.footerServerDot + (ready ? ` ${styles.online}` : '')}
                  role="img"
                  aria-label={connection}
                  aria-hidden={!session.version}
              />
                            {session.version || connection}
                        </>,
                    )}
                </dl>
                <dl className={`${styles.footerGroup} ${styles.footerMetrics}`} title={session.download_dir}>
                    {metric(t('剩余空间', 'Free space'), bytes(free))}
                </dl>
            </div>
            {['down', 'up'].map((dir) => {
                const downloading = dir === 'down'
                const label = downloading ? t('下载', 'Download') : t('上传', 'Upload')
                const Icon = downloading ? ArrowDownOutlined : ArrowUpOutlined
                const field = downloading ? 'downloaded_bytes' : 'uploaded_bytes'
                const rate = stats[downloading ? 'download_speed' : 'upload_speed']
                const liveSpeed = speed(rate)
                const hasTraffic = Number.isFinite(rate) && rate > 0
                const limit = rateLimit(dir)
                const sessionTotal = bytes(stats.current_stats?.[field])
                return (
                    <div
                        className={`${styles.footerGroup} ${styles.footerTransfer} ${downloading ? styles.footerDown : styles.footerUp}`}
                        key={dir}>
                        <span className={styles.footerDirection}>
                            <Icon aria-hidden="true"/>
                            {label}
                        </span>
                        <dl className={styles.footerMetrics} aria-label={label}>
                            {metric(
                                t('实时', 'Live'),
                                <>
                                    <span className={hasTraffic ? styles.activeRate : undefined}>{liveSpeed}</span>
                                    {limit && <span>{limit}</span>}
                                </>,
                                limit ? `${liveSpeed} ${limit}` : liveSpeed,
                            )}
                            {metric(t('会话', 'Session'), sessionTotal, sessionTotal)}
                        </dl>
                    </div>
                )
            })}
            <div className={styles.footerActions}>
                <Button size="small" type="text" icon={<DashboardOutlined/>} onClick={openLimits} disabled={!ready}>
                    {t('限速设置', 'Speed limits')}
                </Button>
                <Button
                    size="small"
                    type={session.alt_speed_enabled ? 'primary' : 'text'}
                    aria-pressed={!!session.alt_speed_enabled}
                    icon={<ThunderboltOutlined/>}
                    disabled={!ready || busy}
                    onClick={toggleAlt}
                >
                    {t('临时限速', 'Alternative limits')}
                </Button>
            </div>
        </footer>
    )
}
