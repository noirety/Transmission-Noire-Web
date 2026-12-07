import React, {useState} from 'react'
import {App, Button, Empty, Input, Space, Tag} from 'antd'
import {Dialog} from '../../../../components/Dialog/Dialog.jsx'
import {EditOutlined} from '@ant-design/icons'
import {rpc} from '../../../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../../../common/workspace/WorkspaceContext.jsx'
import {dash, date} from '../../../../../common/format/format.js'
import {redact} from '../../../../../common/api/transmissionRpc.js'
import {validTrackers} from '../../../../../common/transfers/validation.js'
import styles from './TrackerPanel.module.css'

export function TrackerPanel({r, d}) {
    const {t, lang, version, ready, busy, write} = useWorkspace(),
        {message} = App.useApp()
    const [editing, setEditing] = useState(false),
        [text, setText] = useState(''),
        [loading, setLoading] = useState(false)
    const trackers = [...(d.tracker_stats || [])].sort((a, b) => a.tier - b.tier)
    const announceStates = [
        [t('未活动', 'Inactive')],
        [t('等待', 'Waiting'), 'blue'],
        [t('排队', 'Queued'), 'gold'],
        [t('进行中', 'Active'), 'green'],
    ]

    async function edit() {
        setLoading(true)
        try {
            const res = await rpc.call('torrent_get', {ids: [r.hash_string], fields: ['tracker_list']})
            setText(res.torrents[0].tracker_list)
            setEditing(true)
        } catch (e) {
            message.error(redact(e.message))
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <Space>
                <Button
                    disabled={!ready || busy || version < 17}
                    loading={loading}
                    onClick={edit}
                    icon={<EditOutlined/>}
                >
                    {t('编辑 Tracker', 'Edit trackers')}
                </Button>
                <Button
                    disabled={!ready || busy || !r.status || !trackers.length}
                    onClick={() =>
                        write(
                            () => rpc.call('torrent_reannounce', {ids: [r.hash_string]}),
                            t('已请求汇报', 'Announce requested'),
                        )
                    }
                >
                    {t('重新汇报', 'Reannounce')}
                </Button>
            </Space>
            {!trackers.length && (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={t('此任务未配置 Tracker', 'No trackers configured')}
                />
            )}
            {trackers.map((s) => {
                const [state, color] = announceStates[s.announce_state] ?? [dash]
                const stats = [
                    [t('做种', 'Seeds'), s.seeder_count >= 0 ? s.seeder_count : dash],
                    [t('下载者', 'Leechers'), s.leecher_count >= 0 ? s.leecher_count : dash],
                    [t('累计完成', 'Completed'), s.download_count >= 0 ? s.download_count : dash],
                ]
                return (
                    <section className={styles.trackerRow} key={s.id}>
                        <h4 className={styles.trackerHeading}>
                            <Tag>Tier {s.tier + 1}</Tag>
                            <span className={styles.trackerAddress}>{s.announce || s.host || dash}</span>
                        </h4>
                        <div className={styles.trackerPanels}>
                            <section className={`${styles.trackerPanel} ${styles.trackerAnnounce}`}>
                                <div className={styles.trackerPanelHeading}>
                                    <h5>{t('汇报', 'Announce')}</h5>
                                    <Tag color={color}>
                                        {t('汇报状态', 'Announce state')} · {state}
                                    </Tag>
                                </div>
                                <dl className={styles.trackerTiming}>
                                    <div>
                                        <dt>{t('上次汇报', 'Last announce')}</dt>
                                        <dd>{date(s.last_announce_time, lang)}</dd>
                                    </div>
                                    <div>
                                        <dt>{t('下次汇报', 'Next announce')}</dt>
                                        <dd className={styles.trackerNextAnnounce}>{date(s.next_announce_time, lang)}</dd>
                                    </div>
                                    <div className={styles.trackerResult}>
                                        <dt>{t('汇报结果', 'Announce result')}</dt>
                                        <dd>{s.last_announce_result ? redact(s.last_announce_result) : dash}</dd>
                                    </div>
                                </dl>
                            </section>
                            <section className={styles.trackerPanel}>
                                <div className={styles.trackerPanelHeading}>
                                    <h5>Scrape</h5>
                                </div>
                                <dl className={styles.trackerTiming}>
                                    <div>
                                        <dt>{t('上次 Scrape', 'Last scrape')}</dt>
                                        <dd>{date(s.last_scrape_time, lang)}</dd>
                                    </div>
                                    <div>
                                        <dt>{t('下次 Scrape', 'Next scrape')}</dt>
                                        <dd>{date(s.next_scrape_time, lang)}</dd>
                                    </div>
                                    <div className={styles.trackerResult}>
                                        <dt>{t('Scrape 结果', 'Scrape result')}</dt>
                                        <dd>{s.last_scrape_result ? redact(s.last_scrape_result) : dash}</dd>
                                    </div>
                                </dl>
                                <dl className={styles.trackerMetadata}>
                                    {stats.map(([label, value]) => (
                                        <div key={label}>
                                            <dt>{label}</dt>
                                            <dd>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>
                        </div>
                    </section>
                )
            })}
            {editing && (
                <Dialog
                    open
                    title={t('编辑 Tracker（组间空一行）', 'Edit trackers (blank line between tiers)')}
                    onCancel={() => setEditing(false)}
                    confirmLoading={busy}
                    okButtonProps={{disabled: !ready || !validTrackers(text)}}
                    onOk={async () => {
                        if (
                            await write(
                                () => rpc.call('torrent_set', {ids: [r.hash_string], tracker_list: text}),
                                t('Tracker 已保存', 'Trackers saved'),
                            )
                        )
                            setEditing(false)
                    }}
                >
                    <Input.TextArea rows={8} value={text} onChange={(e) => setText(e.target.value)}/>
                </Dialog>
            )}
        </>
    )
}
