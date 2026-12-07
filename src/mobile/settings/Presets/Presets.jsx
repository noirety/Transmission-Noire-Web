import React, {useState} from 'react'
import {Button, Toast} from 'antd-mobile'
import {useWorkspace} from '../../../common/workspace/WorkspaceContext.jsx'
import {parseLocationPreferences} from '../../../common/settings/locationPreferences.js'
import {Field} from '../../components/Field/Field.jsx'
import {MobilePage} from '../../components/MobilePage/MobilePage.jsx'
import {Notice} from '../../components/Notice/Notice.jsx'
import formStyles from '../../components/FormLayout/FormLayout.module.css'

export default function Presets({close}) {
    const {t, presets, aliases, setPresets, setAliases} = useWorkspace()
    const [locations, setLocations] = useState(presets.join('\n'))
    const [aliasText, setAliasText] = useState(Object.entries(aliases).map(([host, name]) => host + ' = ' + name).join('\n'))
    const [issue, setIssue] = useState('')

    function save() {
        const locationsAndAliases = parseLocationPreferences(locations, aliasText)
        if (!locationsAndAliases) {
            setIssue(t('settings.presets.invalidAlias'))
            return
        }
        const locationsSaved = setPresets(locationsAndAliases.presets)
        const aliasesSaved = setAliases(locationsAndAliases.aliases)
        Toast.show({
            content: locationsSaved && aliasesSaved ? t('settings.saved')
                : t('settings.presets.storageUnavailable')
        })
        close()
    }

    return <MobilePage title={t('settings.presets.title')} close={close}
                       footer={<Button block color="primary" onClick={save}>{t('common.save')}</Button>}>
        <div className={formStyles.form}>
            {issue && <Notice danger>{issue}</Notice>}
            <Field type="area" label={t('settings.presets.locationsOnePerLine')} value={locations}
                   onChange={setLocations}/>
            <Field type="area" label={t('settings.presets.trackerAliases')}
                   value={aliasText} onChange={setAliasText}/>
        </div>
    </MobilePage>
}
