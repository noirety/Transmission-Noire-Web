import React from 'react'
import {Button, SearchBar} from 'antd-mobile'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {emptyFilter} from '../../../common/transfers/transferList.js'
import {Choices} from '../../components/Choices/Choices.jsx'
import {Field} from '../../components/Field/Field.jsx'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import styles from './MobileFilters.module.css'
import formStyles from '../../components/FormLayout/FormLayout.module.css'

export default function Filters({filter, counts, sort, setSort, update, close}) {
    const {t, rows, aliases} = useWorkspace()
    const labels = [...new Set(rows.flatMap((row) => row.labels))].sort()
    const sites = [...new Set(rows.flatMap((row) => row.sites))].sort()
    const optionsFor = (group, values, name) => [
        ...values.map((value) => [
            (group === 'labels' ? 'label:' : 'site:') + value,
            name(value),
            String(counts[group].get(value) ?? 0),
        ]),
        ['none', t('filters.notSet'), String(counts[group].get(null) ?? 0)],
    ]
    const sortOptions = [
        ['name', t('filters.name')], ['status', t('filters.state')], ['added_date', t('library.addedDate')],
        ['queue_position', t('filters.queueOrder')],
        ['percent_done', filter.status === 'check' ? t('common.verificationProgress') : t('common.progress')],
        ['size_when_done', t('common.selectedSize')], ['seeds', t('filters.seeds')], ['leeches', t('filters.leechers')],
        ['rate_download', t('stats.downloadRate')], ['rate_upload', t('stats.uploadRate')],
        ['eta', t('filters.eta')], ['upload_ratio', t('common.ratio')], ['download_dir', t('filters.location')],
        ['downloaded_ever', t('filters.downloaded')], ['uploaded_ever', t('filters.uploaded')],
    ]

    function renderFilter(group, values, display, title) {
        const multiple = group === 'labels'
        const prefix = multiple ? 'label:' : 'site:'
        const selected = filter[group].map((value) => value == null ? 'none' : prefix + value)
        const options = optionsFor(group, values, display).map(([value, label, count]) => [
            value,
            multiple ? label : <span className={styles.filterTrackerAddress} title={label}>{label}</span>,
            count,
        ])

        function change(next) {
            const keys = multiple ? next : next === undefined ? [] : [next]
            update({[group]: keys.map((value) => value === 'none' ? null : value.slice(prefix.length))})
        }

        return (
            <section className={`${formStyles.stack} ${styles.filterGroup}`}>
                <h3>{title}</h3>
                <Choices
                    className={multiple ? styles.filterOptions : `${styles.filterOptions} ${styles.filterTrackers}`}
                    columns={2} multiple={multiple} allowClear={!multiple} options={options}
                    value={multiple ? selected : selected[0]} change={change}/>
            </section>
        )
    }

    return (
        <MobilePage title={t('filters.title')} close={close} footer={
            <div className={formStyles.inline}>
                <Button fill="outline" onClick={() => update(emptyFilter)}>{t('filters.clear')}</Button>
                <Button color="primary" onClick={close}>{t('common.confirm')}</Button>
            </div>
        }>
            <div className={formStyles.form}>
                <div className={formStyles.inline}>
                    <Field label={t('filters.sortBy')} type="select" options={sortOptions} value={sort.key}
                           onChange={(key) => setSort({...sort, key})}/>
                    <Field label={t('filters.order')} type="select"
                           options={[[false, t('filters.ascending')], [true, t('filters.descending')]]}
                           value={sort.desc} onChange={(desc) => setSort({...sort, desc})}/>
                </div>
                <SearchBar className={styles.filterSearch} value={filter.search}
                           placeholder={t('filters.searchTorrentNames')}
                           onChange={(search) => update({search})}/>
                {renderFilter('labels', labels, (value) => value, t('common.labels'))}
                {renderFilter('sites', sites, (value) => aliases[value] || value, t('common.tracker'))}
            </div>
        </MobilePage>
    )
}
