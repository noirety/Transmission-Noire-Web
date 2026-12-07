import React, {useState} from 'react'
import {Alert, Form, InputNumber, Select} from 'antd'
import {Dialog} from '../../components/Dialog/Dialog.jsx'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {unique} from '../../../common/collections.js'
import {Field} from '../../components/Field/Field.jsx'
import {clock, speedLimitDays} from '../../../common/settings/settingsSchema.js'
import {getSpeedLimitChanges, saveSessionChanges} from '../../../common/settings/sessionSettings.js'
import formStyles from '../../components/FormLayout/FormLayout.module.css'

const rateValues = [50, 100, 250, 500, 1000, 2500, 5000, 10000]

export default function Limits({close}) {
    const {session, t, ready, busy, write} = useWorkspace(),
        [base] = useState(session),
        [draft, setDraft] = useState(session),
        [custom, setCustom] = useState({})
    const [issue, setIssue] = useState('')
    const set = (k, v) => setDraft((d) => ({...d, [k]: v}))
    const days = speedLimitDays(t)

    function rate(dir, alt) {
        const key = (alt ? 'alt_speed_' : 'speed_limit_') + dir,
            enabled = key + '_enabled'
        const options = unique([...rateValues, session[key], draft[key]].filter(Number.isFinite))
            .sort((a, b) => a - b)
            .map((v) => ({value: v, label: v >= 1000 ? v / 1000 + ' MB/s' : v + ' kB/s'}))
        if (!alt) options.unshift({value: 'off', label: t('不限速', 'Unlimited')})
        options.push({value: 'custom', label: t('自定义…', 'Custom…')})
        return (
            <Form.Item
                label={dir === 'down' ? t('下载限速', 'Download limit') : t('上传限速', 'Upload limit')}
                key={key}
            >
                <Select
                    virtual={false}
                    aria-label={
                        (alt ? t('临时', 'Alternative ') : t('常规', 'Normal ')) +
                        (dir === 'down' ? t('下载限速', 'download limit') : t('上传限速', 'upload limit'))
                    }
                    value={custom[key] ? 'custom' : !alt && !draft[enabled] ? 'off' : draft[key]}
                    options={options}
                    onChange={(v) => {
                        setCustom((o) => ({...o, [key]: v === 'custom'}))
                        if (!alt) set(enabled, v !== 'off')
                        if (v === 'off') set(key, base[key])
                        if (typeof v === 'number') set(key, v)
                    }}
                />
                {custom[key] && (
                    <InputNumber
                        aria-label="kB/s"
                        addonAfter="kB/s"
                        min={0}
                        precision={0}
                        value={draft[key]}
                        onChange={(v) => set(key, v)}
                    />
                )}
            </Form.Item>
        )
    }

    async function save() {
        const {changes, invalid} = getSpeedLimitChanges(base, draft)
        if (invalid) {
            setIssue(t('请输入有效的限速', 'Enter a valid speed limit'))
            return
        }
        setIssue('')
        if (await saveSessionChanges(rpc, write, changes, t('限速已保存', 'Speed limits saved'))) close()
    }

    return (
        <Dialog
            open
            title={t('限速设置', 'Speed limits')}
            onCancel={close}
            onOk={save}
            okText={t('保存', 'Save')}
            okButtonProps={{disabled: !ready}}
            confirmLoading={busy}
        >
            <Form layout="vertical">
                {issue && <Alert type="error" message={issue}/>}
                {[false, true].map((alt) => (
                    <section key={String(alt)}>
                        <h4>{alt ? t('临时限速', 'Alternative limits') : t('常规限速', 'Normal limits')}</h4>
                        <div className={formStyles.twoCol}>
                            {rate('down', alt)}
                            {rate('up', alt)}
                        </div>
                    </section>
                ))}
                <Field
                    type="switch"
                    label={t('按服务器时间启用临时限速', 'Schedule alternative limits (server time)')}
                    value={draft.alt_speed_time_enabled}
                    onChange={(v) => set('alt_speed_time_enabled', v)}
                />
                <div className={formStyles.twoCol}>
                    {[
                        ['begin', t('开始时间', 'Start time')],
                        ['end', t('结束时间', 'End time')],
                    ].map(([k, label]) => (
                        <Field
                            key={k}
                            label={label}
                            type="select"
                            disabled={!draft.alt_speed_time_enabled}
                            options={clock}
                            value={draft['alt_speed_time_' + k]}
                            onChange={(v) => set('alt_speed_time_' + k, v)}
                        />
                    ))}
                </div>
                <Field
                    type="select"
                    label={t('生效日期', 'Active days')}
                    options={days}
                    disabled={!draft.alt_speed_time_enabled}
                    value={draft.alt_speed_time_day}
                    onChange={(v) => set('alt_speed_time_day', v)}
                />
            </Form>
        </Dialog>
    )
}
