import React from 'react'
import {DownOutline, UpOutline} from 'antd-mobile-icons'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {bytes, dash, duration, ratio, speed} from '../../../common/format/format.js'
import {TabPage} from '../../components/TabPage/TabPage.jsx'
import styles from './MobileStatistics.module.css'

export default function MobileStatistics() {
    const {stats, session, free, t, ready, time} = useWorkspace()
    const rates = [
        ['down', t('stats.downloadRate'), DownOutline, stats.download_speed],
        ['up', t('stats.uploadRate'), UpOutline, stats.upload_speed],
    ]
    const periods = [stats.current_stats ?? {}, stats.cumulative_stats ?? {}]
    const measurements = [
        [t('stats.downloaded'), (period) => bytes(period.downloaded_bytes)],
        [t('stats.uploaded'), (period) => bytes(period.uploaded_bytes)],
        [t('common.ratio'), (period) => period.downloaded_bytes
            ? ratio(period.uploaded_bytes / period.downloaded_bytes)
            : period.uploaded_bytes ? '∞' : dash],
        [t('stats.activeTime'), (period) => duration(period.seconds_active)],
        [t('stats.filesAdded'), (period) => period.files_added],
        [t('stats.sessions'), (period) => period.session_count],
    ]
    const connection = ready ? t('stats.connected') : time ? t('stats.reconnecting') : t('stats.awaitingConnection')
    return (
        <TabPage>
            <div className={styles.stats}>
                <header className={styles.statsHeader}>
                    <h2>{t('stats.title')}</h2>
                    <span className={styles.statsConnection} data-connected={ready} role="status">{connection}</span>
                </header>
                <section className={styles.statsOverview} aria-label={t('stats.serverAndRates')}>
                    <dl className={styles.statsRates}>
                        {rates.map(([direction, label, Icon, rate]) => {
                            const limit = session.alt_speed_enabled ? session['alt_speed_' + direction]
                                : session['speed_limit_' + direction + '_enabled'] ? session['speed_limit_' + direction] : null
                            return (
                                <div className={styles.statsRate} data-direction={direction} key={direction}>
                                    <dt><Icon aria-hidden="true"/>{label}</dt>
                                    <dd>
                                        <strong>{speed(rate)}</strong>
                                        {limit != null && <small>{t('stats.limitValue', {speed: speed(limit * 1000)})}</small>}
                                    </dd>
                                </div>
                            )
                        })}
                    </dl>
                    <dl className={styles.statsServer}>
                        <div>
                            <dt>{t('stats.serverVersion')}</dt>
                            <dd>{session.version ?? dash}</dd>
                        </div>
                        <div>
                            <dt>{t('stats.freeSpace')}</dt>
                            <dd>{bytes(free)}</dd>
                        </div>
                    </dl>
                </section>
                <div className={styles.statsComparison}>
                    <table aria-label={t('stats.comparison')}>
                        <thead>
                        <tr>
                            <th scope="col" aria-label={t('stats.metric')}/>
                            <th scope="col">{t('stats.currentSession')}</th>
                            <th scope="col">{t('stats.lifetime')}</th>
                        </tr>
                        </thead>
                        <tbody>
                        {measurements.map(([label, format]) => (
                            <tr key={label}>
                                <th scope="row">{label}</th>
                                <td>{format(periods[0]) ?? dash}</td>
                                <td>{format(periods[1]) ?? dash}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </TabPage>
    )
}
