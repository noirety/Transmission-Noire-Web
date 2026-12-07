import React, {useState} from 'react'
import {Button, Form} from 'antd'
import {rpc} from '../../../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../../../common/workspace/WorkspaceContext.jsx'
import {Field} from '../../../../components/Field/Field.jsx'
import {priorities} from '../../../../../common/transfers/transferLabels.js'
import styles from './Options.module.css'

export function Options({r, d}) {
    const {t, ready, busy, write} = useWorkspace(),
        [patch, setPatch] = useState({})
    const config = {...d, ...patch}
    const canSave = ready && Object.keys(patch).length > 0 && Object.values(patch).every((v) => v != null)
    const modes = [
        [0, t('遵循全局', 'Use global')],
        [1, t('按任务限制', 'Per-torrent limit')],
        [2, t('不限', 'Unlimited')],
    ]
    const rates = [
        ['download', t('下载限速', 'Download limit'), t('限制下载速度', 'Limit download speed')],
        ['upload', t('上传限速', 'Upload limit'), t('限制上传速度', 'Limit upload speed')],
    ]
    const honorLimits = t('遵循全局限速', 'Honor session limits')
    const priority = t('带宽优先级', 'Bandwidth priority')
    const bandwidthGroup = t('带宽组', 'Bandwidth group')
    const peerLimit = t('最大节点数', 'Peer limit')
    const sequential = t('顺序下载', 'Sequential download')

    function control(key, label, type, {disabled = false, ...props} = {}) {
        if (!(key in d)) return null
        return (
            <Field
                key={key}
                controlOnly
                type={type}
                label={label}
                value={config[key]}
                disabled={busy || disabled}
                onChange={(value) => setPatch((current) => ({...current, [key]: value}))}
                {...props}
            />
        )
    }

    function optionRow(label, ...controls) {
        if (!controls.some(Boolean)) return null
        return (
            <div className={styles.transferOptionRow} key={label}>
                <span>{label}</span>
                <div className={styles.transferOptionControls}>{controls}</div>
            </div>
        )
    }

    async function save() {
        if (busy || !canSave) return
        if (await write(() => rpc.call('torrent_set', {ids: [r.hash_string], ...patch}), t('选项已保存', 'Options saved')))
            setPatch({})
    }

    return (
        <Form size="small" onFinish={save}>
            <div className={styles.transferOptionsColumns}>
                <section className={styles.transferOptionGroup}>
                    <h4>{t('限速与带宽', 'Speed and bandwidth')}</h4>
                    {rates.map(([direction, label, switchLabel]) =>
                        optionRow(
                            label,
                            control(`${direction}_limited`, switchLabel, 'switch'),
                            control(`${direction}_limit`, `${label} (kB/s)`, 'number', {
                                disabled: !config[`${direction}_limited`],
                                suffix: 'kB/s',
                            }),
                        ),
                    )}
                    {optionRow(honorLimits, control('honors_session_limits', honorLimits, 'switch'))}
                    {optionRow(priority, control('bandwidth_priority', priority, 'select', {options: priorities(t)}))}
                    {optionRow(bandwidthGroup, control('group', bandwidthGroup, 'text'))}
                </section>
                <div className={styles.transferOptionsStack}>
                    <section className={styles.transferOptionGroup}>
                        <h4>{t('做种规则', 'Seeding rules')}</h4>
                        {optionRow(
                            t('分享率', 'Ratio'),
                            control('seed_ratio_mode', t('分享率规则', 'Ratio rule'), 'select', {options: modes}),
                            control('seed_ratio_limit', t('目标分享率', 'Ratio target'), 'number', {
                                disabled: config.seed_ratio_mode !== 1,
                                step: 0.01,
                            }),
                        )}
                        {optionRow(
                            t('空闲停止', 'Idle stop'),
                            control('seed_idle_mode', t('空闲停止规则', 'Idle rule'), 'select', {options: modes}),
                            control('seed_idle_limit', t('空闲分钟数', 'Idle minutes'), 'number', {
                                disabled: config.seed_idle_mode !== 1,
                                suffix: t('分钟', 'min'),
                            }),
                        )}
                    </section>
                    <section className={styles.transferOptionGroup}>
                        <h4>{t('连接与下载', 'Connections and download')}</h4>
                        {optionRow(peerLimit, control('peer_limit', peerLimit, 'number'))}
                        {optionRow(sequential, control('sequential_download', sequential, 'switch'))}
                    </section>
                </div>
            </div>
            <div className={styles.transferOptionsFooter}>
                <Button type="primary" htmlType="submit" loading={busy} disabled={!canSave}>
                    {t('保存选项', 'Save options')}
                </Button>
            </div>
        </Form>
    )
}
