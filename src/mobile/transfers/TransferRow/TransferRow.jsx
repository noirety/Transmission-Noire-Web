import React, {useMemo} from 'react'
import {Button, Checkbox, ProgressBar} from 'antd-mobile'
import {
    ClockCircleOutline,
    DownlandOutline,
    DownOutline,
    MoreOutline,
    UploadOutline,
    UpOutline
} from 'antd-mobile-icons'
import {bytes, dash, date, speed} from '../../../common/format/format.js'
import {isVerification, transferProgress} from '../../../common/transfers/transferStatus.js'
import {statusName} from '../../../common/transfers/transferLabels.js'
import styles from './TransferRow.module.css'

function addedDateFormats(locale) {
    const day = {month: '2-digit', day: '2-digit'}
    return {
        thisYear: new Intl.DateTimeFormat(locale, {...day, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}),
        earlier: new Intl.DateTimeFormat(locale, {...day, year: 'numeric'}),
    }
}

const dateFormats = {zh: addedDateFormats('zh-CN'), en: addedDateFormats('en-GB')}

export function TransferRow({row, position, t, lang, aliases, selecting, selected, selectionEvents, toggle, open, actions}) {
    const progress = transferProgress(row)
    const downloading = row.status === 4
    const verifying = isVerification(row)
    const status = row.error ? 'error' : verifying ? 'verifying' : downloading ? 'downloading' : row.status === 6 ? 'seeding' : 'idle'
    const trackers = row.sites.map((host) => aliases[host] || host).join(' · ')
    const labels = row.labels.join(' · ')
    const currentYear = new Date().getFullYear()
    const [addedAt, fullAddedAt] = useMemo(() => {
        const added = new Date(row.added_date * 1000)
        if (!(row.added_date > 0) || !Number.isFinite(added.getTime())) return [dash, dash]
        const formats = dateFormats[lang === 'zh' ? 'zh' : 'en']
        const format = added.getFullYear() === currentYear ? formats.thisYear : formats.earlier
        return [format.format(added), date(row.added_date, lang)]
    }, [row.added_date, lang, currentYear])
    const downloadRate = row.rate_download > 0 && Number.isFinite(row.rate_download) ? speed(row.rate_download) : null
    const uploadRate = row.rate_upload > 0 && Number.isFinite(row.rate_upload) ? speed(row.rate_upload) : null
    return (
        <li className={styles.transfer} {...selectionEvents}>
            {selecting && <div className={styles.rowSelect} data-range-select>
                <Checkbox checked={selected} onChange={toggle} aria-label={t('library.row.selectTorrent', {name: row.name})}/>
            </div>}
            <button type="button" className={styles.transferMain} onClick={selecting ? toggle : open}
                    aria-pressed={selecting ? selected : undefined} data-range-select>
        <span className={styles.transferHeading}>
          <span className={styles.transferIndex} aria-hidden="true">{position}</span>
          <span className={styles.transferName}>{row.name}</span>
            {trackers ? <span className={styles.transferTrackers} title={trackers}>{trackers}</span> : null}
        </span>
                {labels ? <span className={styles.transferMeta}>{labels}</span> : null}
                <span className={styles.transferProgress} data-status={status}>
          <span className={styles.transferState} data-status={status}>
            {row.error ? t('common.error') : statusName(row.status, t)}
          </span>
          <span
              role="progressbar"
              aria-valuenow={progress}
              aria-label={verifying ? t('common.verificationProgress') : t('common.progress')}
          >
            <ProgressBar percent={progress}/>
          </span>
          <span className={styles.transferPercent}>{progress}%</span>
        </span>
                <span className={styles.transferFooter}>
                    <span className={styles.transferMetricRow}>
                        <span className={styles.transferMetrics}>
                            <span>
                                <DownlandOutline role="img"
                                                 aria-label={downloading ? t('filters.downloaded') : t('common.selectedSize')}/>
                                {' '}{bytes(downloading ? row.downloaded_ever : row.size_when_done)}
                            </span>
                            <span><UploadOutline role="img" aria-label={t('filters.uploaded')}/> {bytes(row.uploaded_ever)}</span>
                        </span>
                        <span className={styles.transferAdded} title={`${t('library.row.addedTime')} · ${fullAddedAt}`}>
                            <ClockCircleOutline aria-hidden="true"/> {addedAt}
                        </span>
                    </span>
                    {downloadRate || uploadRate ? (
                        <span className={styles.transferRates}>
                            {downloadRate ? (
                                <span title={`${t('library.row.downloadSpeed')} · ${downloadRate}`}>
                                    <DownOutline aria-hidden="true"/> {downloadRate}
                                </span>
                            ) : null}
                            {uploadRate ? (
                                <span title={`${t('library.row.uploadSpeed')} · ${uploadRate}`}>
                                    <UpOutline aria-hidden="true"/> {uploadRate}
                                </span>
                            ) : null}
                        </span>
                    ) : null}
                </span>
            </button>
            {!selecting && <Button className={styles.rowMore} fill="none" aria-label={t('actions.title')}
                                   onClick={actions}><MoreOutline className={styles.moreIcon} aria-hidden="true"/></Button>}
        </li>
    )
}
