import React, {useId, useState} from 'react'
import {Alert, App, Button, Form, Space, Tabs} from 'antd'
import {Dialog} from '../../components/Dialog/Dialog.jsx'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {Field} from '../../components/Field/Field.jsx'
import {redact} from '../../../common/api/transmissionRpc.js'
import {encryptionOptions, settingsSchema as schema} from '../../../common/settings/settingsSchema.js'
import {getSessionSettingsChanges, saveSessionChanges} from '../../../common/settings/sessionSettings.js'
import {parseLocationPreferences} from '../../../common/settings/locationPreferences.js'
import {PortStatus} from '../PortStatus/PortStatus.jsx'
import styles from './Preferences.module.css'

export default function Preferences({close, initial = 'torrents', zIndex}) {
    const formId = useId()
    const {session, presets, setPresets, aliases, setAliases, t, write, busy, ready} = useWorkspace()
    const {message} = App.useApp()
    const [tab, setTab] = useState(initial),
        [base, setBase] = useState(session),
        [draft, setDraft] = useState(session)
    const [locations, setLocations] = useState(presets.join('\n')),
        [aliasText, setAliasText] = useState(
            Object.entries(aliases)
                .map(([k, v]) => k + ' = ' + v)
                .join('\n'),
        )
    const [issue, setIssue] = useState(''),
        [block, setBlock] = useState(null),
        [updating, setUpdating] = useState(false),
        [generation, setGeneration] = useState(0)
    const update = (key, v) => setDraft((d) => ({...d, [key]: v}))

    function invalid(section, key, message) {
        setTab(section)
        setIssue(message)
        requestAnimationFrame(() => document.getElementById(formId + key)?.focus())
    }

    async function save() {
        const {changes, invalid: field, retestPort} = getSessionSettingsChanges(base, draft)
        if (field) {
            invalid(field.section, field.key, t('settings.server.invalidField', {field: t(`settings.fields.${field.key}`)}))
            return
        }
        const locationsAndAliases = parseLocationPreferences(locations, aliasText)
        if (!locationsAndAliases) {
            invalid('locations', 'aliases', t('站点别名请使用 主机名 = 名称', 'Use hostname = name for tracker aliases'))
            return
        }
        setIssue('')
        if (!await saveSessionChanges(rpc, write, changes)) return
        setBase((current) => ({...current, ...changes}))
        const ok1 = setPresets(locationsAndAliases.presets)
        const ok2 = setAliases(locationsAndAliases.aliases)
        if (!ok1 || !ok2)
            message.warning(
                t(
                    '本机偏好仅在本页有效，刷新后失效',
                    'Browser storage is unavailable. Preferences last for this page only.',
                ),
            )
        if ('peer_port' in base && (tab === 'network' || retestPort)) {
            setTab('network')
            setGeneration((n) => n + 1)
            message.success(t('设置已保存，正在检测端口', 'Settings saved. Testing the port.'))
            return
        }
        message.success(t('设置已保存', 'Settings saved'))
    }

    function magnet(remove) {
        try {
            const url = location.origin + location.pathname + '?magnet=%s'
            navigator[remove ? 'unregisterProtocolHandler' : 'registerProtocolHandler']('magnet', url)
            message.info(t('已向浏览器提交请求', 'Request sent to the browser'))
        } catch (e) {
            message.error(redact(e.message))
        }
    }

    const options = encryptionOptions(t)

    function panel(section) {
        if (section === 'locations')
            return (
                <>
                    <Field
                        type="area"
                        label={t('预设目录（每行一个）', 'Location presets (one per line)')}
                        value={locations}
                        onChange={setLocations}
                    />
                    <Field
                        type="area"
                        label={t('Tracker 站点别名（主机名 = 名称）', 'Tracker aliases (hostname = name)')}
                        id={formId + 'aliases'}
                        value={aliasText}
                        onChange={setAliasText}
                    />
                </>
            )
        return (
            <>
                {schema[section]
                    .filter(([k]) => k in base)
                    .map(([key, type, parent]) => (
                        <React.Fragment key={key}>
                            <Field
                                id={formId + key}
                                type={type}
                                label={t(`settings.fields.${key}`)}
                                value={draft[key]}
                                onChange={(v) => update(key, v)}
                                disabled={!!parent && !draft[parent]}
                                step={key === 'seed_ratio_limit' ? 0.01 : 1}
                                options={options}
                            />
                            {key === 'peer_port' && tab === 'network' && <PortStatus generation={generation}/>}
                        </React.Fragment>
                    ))}
                {section === 'torrents' && (
                    <div className={styles.diagnostic}>
                        <Space wrap>
                            {t('磁力链接处理程序', 'Magnet link handler')}
                            <Button
                                size="small"
                                disabled={!navigator.registerProtocolHandler}
                                onClick={() => magnet(false)}
                            >
                                {t('注册', 'Register')}
                            </Button>
                            <Button
                                size="small"
                                disabled={!navigator.unregisterProtocolHandler}
                                onClick={() => magnet(true)}
                            >
                                {t('移除', 'Remove')}
                            </Button>
                        </Space>
                    </div>
                )}
                {section === 'peers' && (
                    <Space>
                        <Button
                            loading={updating}
                            disabled={!ready || !base.blocklist_enabled || updating}
                            onClick={async () => {
                                setUpdating(true)
                                try {
                                    const res = await rpc.call('blocklist_update')
                                    setBlock(res.blocklist_size)
                                } catch (e) {
                                    message.error(redact(e.message))
                                } finally {
                                    setUpdating(false)
                                }
                            }}
                        >
                            {t('更新已保存的屏蔽列表', 'Update saved blocklist')}
                        </Button>
                        {block != null && block + ' ' + t('条规则', 'rules')}
                    </Space>
                )}
            </>
        )
    }

    const tabs = [
        ['torrents', t('种子', 'Torrents')],
        ['peers', t('节点', 'Peers')],
        ['network', t('网络', 'Network')],
        ['locations', t('下载位置预设', 'Location presets')],
    ]
    return (
        <Dialog
            open
            zIndex={zIndex}
            width={610}
            title={t('设置', 'Settings')}
            onCancel={close}
            onOk={save}
            confirmLoading={busy}
            okButtonProps={{disabled: !ready}}
            okText={t('保存', 'Save')}
        >
            {issue && <Alert type="error" message={issue}/>}
            <Form layout="vertical">
                <Tabs
                    activeKey={tab}
                    onChange={setTab}
                    items={tabs.map(([key, label]) => ({
                        key,
                        label,
                        children: <div className={styles.formScroll} data-section={key}>{panel(key)}</div>,
                    }))}
                />
            </Form>
        </Dialog>
    )
}
