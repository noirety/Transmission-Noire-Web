import {createInstance} from 'i18next'
import en from './locales/en.json' with {type: 'json'}
import zh from './locales/zh.json' with {type: 'json'}

const i18n = createInstance()
i18n.init({
    lng: 'zh',
    supportedLngs: ['zh', 'en'],
    fallbackLng: 'zh',
    resources: {zh: {translation: zh}, en: {translation: en}},
    initAsync: false,
    interpolation: {escapeValue: false},
})

const translators = {zh: i18n.getFixedT('zh'), en: i18n.getFixedT('en')}

export function getTranslator(language) {
    return language === 'en' ? translators.en : translators.zh
}
