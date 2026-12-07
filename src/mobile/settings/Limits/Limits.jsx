import React, {useState} from 'react'
import {Button} from 'antd-mobile'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {clock, speedLimitDays} from '../../../common/settings/settingsSchema.js'
import {getSpeedLimitChanges, saveSessionChanges} from '../../../common/settings/sessionSettings.js'
import {Field} from '../../components/Field/Field.jsx'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import {Notice} from '../../components/Notice/Notice.jsx'
import formStyles from '../../components/FormLayout/FormLayout.module.css'

export function Limits({close}) {
    const {t, session, ready, busy, write} = useWorkspace()
    const [base] = useState(session)
    const [draft, setDraft] = useState(session)
    const [issue, setIssue] = useState('')
    const set = (key, value) => setDraft((current) => ({...current, [key]: value}))
    const days = speedLimitDays(t)
    if (!days.some(([key]) => key === draft.alt_speed_time_day) && Number.isInteger(draft.alt_speed_time_day))
        days.push([draft.alt_speed_time_day, t('settings.limits.currentCustomDays')])

    async function save() {
        const {changes, invalid} = getSpeedLimitChanges(base, draft)
        if (invalid) {
            setIssue(t('settings.limits.invalidSpeed'))
            return
        }
        setIssue('')
        if (await saveSessionChanges(rpc, write, changes, t('settings.limits.speedLimitsSaved'))) close()
    }

    return <MobilePage title={t('settings.limits.speedLimits')} close={close} busy={busy} footer={
        <Button block color="primary" loading={busy} disabled={!ready || busy}
                onClick={save}>{t('common.save')}</Button>
    }>
        <div className={formStyles.form}>
            {issue && <Notice danger>{issue}</Notice>}
            {[false, true].map((alt) => <section key={String(alt)} className={formStyles.stack}>
                <h3>{alt ? t('settings.limits.alternativeLimits') : t('settings.limits.normalLimits')}</h3>
                {[['down', t('settings.limits.downloadLimit')], ['up', t('settings.limits.uploadLimit')]].map(([direction, label]) => {
                    const key = (alt ? 'alt_speed_' : 'speed_limit_') + direction
                    const enabled = key + '_enabled'
                    return <React.Fragment key={key}>
                        {!alt && <Field label={t('settings.limits.enableDirection', {limit: label})} type="switch" disabled={busy}
                                        value={draft[enabled]} onChange={(value) => set(enabled, value)}/>}
                        <Field type="number" label={label + ' (kB/s)'} value={draft[key]}
                               disabled={busy || (!alt && !draft[enabled])}
                               onChange={(value) => set(key, value)}/>
                    </React.Fragment>
                })}
            </section>)}
            <section className={formStyles.stack}>
                <h3>{t('settings.limits.alternativeLimitsSchedule')}</h3>
                <Field type="switch" label={t('settings.limits.enableOnServerTime')}
                       value={draft.alt_speed_time_enabled}
                       disabled={busy} onChange={(value) => set('alt_speed_time_enabled', value)}/>
                {[
                    ['alt_speed_time_begin', t('settings.limits.startTime')],
                    ['alt_speed_time_end', t('settings.limits.endTime')],
                    ['alt_speed_time_day', t('settings.limits.activeDays')],
                ].map(([key, label]) => {
                    const intervals = key === 'alt_speed_time_day' ? days : clock
                    const value = draft[key]
                    const options = intervals.some(([key]) => key === value) || !Number.isInteger(value) ? intervals : [
                        [value, String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0')], ...intervals,
                    ]
                    return <Field key={key} type="select" {...{label, options, value}}
                                  disabled={busy || !draft.alt_speed_time_enabled}
                                  onChange={(value) => set(key, value)}/>
                })}
            </section>
        </div>
    </MobilePage>
}
