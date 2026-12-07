import React, {useState} from 'react'
import {Button, Toast} from 'antd-mobile'
import {rpc} from '../../../common/api/workspaceRequests.js'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {redact} from '../../../common/api/transmissionRpc.js'
import {encryptionOptions, settingsSchema} from '../../../common/settings/settingsSchema.js'
import {getSessionSettingsChanges, saveSessionChanges} from '../../../common/settings/sessionSettings.js'
import {Field} from '../../components/Field/Field.jsx'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import {Notice} from '../../components/Notice/Notice.jsx'
import {PortStatus} from '../PortStatus/PortStatus.jsx'
import formStyles from '../../components/FormLayout/FormLayout.module.css'

export function ServerSettings({section, title, close}) {
    const {t, session, ready, busy, write} = useWorkspace()
    const [base, setBase] = useState(session)
    const [draft, setDraft] = useState(session)
    const [issue, setIssue] = useState('')
    const [rules, setRules] = useState(null)
    const [updating, setUpdating] = useState(false)
    const [generation, setGeneration] = useState(0)
    const fields = settingsSchema[section].filter(([key]) => key in base)
    const encryption = encryptionOptions(t)

    async function save() {
        const {changes, invalid, retestPort} = getSessionSettingsChanges(base, draft, [section])
        if (invalid) {
            setIssue(t('settings.server.invalidField', {field: t(`settings.fields.${invalid.key}`)}))
            return
        }
        setIssue('')
        if (!await saveSessionChanges(rpc, write, changes, t('settings.saved'))) return
        if (retestPort) {
            setBase({...base, ...changes})
            setGeneration((count) => count + 1)
        } else close()
    }

    async function updateBlocklist() {
        setUpdating(true)
        try {
            const result = await rpc.call('blocklist_update')
            setRules(result.blocklist_size)
        } catch (error) {
            Toast.show({icon: 'fail', content: redact(error.message)})
        } finally {
            setUpdating(false)
        }
    }

    function magnet(remove) {
        const method = remove ? 'unregisterProtocolHandler' : 'registerProtocolHandler'
        try {
            navigator[method]('magnet', location.origin + location.pathname + '?magnet=%s')
            Toast.show({content: t('settings.server.browserRequestSent')})
        } catch (error) {
            Toast.show({icon: 'fail', content: redact(error.message)})
        }
    }

    return <MobilePage title={title} close={close} busy={busy} footer={
        <Button block color="primary" loading={busy} disabled={!ready || busy}
                onClick={save}>{t('common.save')}</Button>
    }>
        <div className={formStyles.form}>
            {issue && <Notice danger>{issue}</Notice>}
            {fields.map(([key, type, parent]) => (
                <React.Fragment key={key}>
                    <Field label={t(`settings.fields.${key}`)} type={type}
                           value={draft[key]} disabled={busy || (parent && !draft[parent])} options={encryption}
                           step={key === 'seed_ratio_limit' ? 0.01 : 1}
                           onChange={(value) => setDraft((current) => ({...current, [key]: value}))}/>
                    {key === 'peer_port' && <PortStatus generation={generation}/>}
                </React.Fragment>
            ))}
            {section === 'peers' && <section className={formStyles.stack}>
                <Button fill="outline" loading={updating} disabled={!ready || !base.blocklist_enabled || updating}
                        onClick={updateBlocklist}>
                    {t('settings.server.updateSavedBlocklist')}
                </Button>
                {rules != null && <span>{t('settings.server.blocklistRules', {count: rules})}</span>}
            </section>}
            {section === 'torrents' && navigator.registerProtocolHandler && <section className={formStyles.stack}>
                <h3>{t('settings.server.magnetLinkHandler')}</h3>
                <div className={formStyles.inline}>
                    <Button fill="outline" onClick={() => magnet(false)}>{t('settings.server.register')}</Button>
                    <Button fill="outline" disabled={!navigator.unregisterProtocolHandler}
                            onClick={() => magnet(true)}>{t('common.remove')}</Button>
                </div>
            </section>}
        </div>
    </MobilePage>
}
