import {unique} from '../collections.js'

const lines = (text) => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

export function downloadPathOptions(defaultPath, presets) {
    return unique([defaultPath, ...presets].filter(Boolean)).map((value) => ({
        value,
        isDefault: value === defaultPath,
    }))
}

export function parseLocationPreferences(locations, aliasText) {
    const pairs = []
    for (const line of lines(aliasText)) {
        const match = line.match(/^([^\s=/:]+)\s*=\s*(.+)$/)
        if (!match) return null
        pairs.push([match[1].toLowerCase(), match[2].trim()])
    }
    return {presets: unique(lines(locations)), aliases: Object.fromEntries(pairs)}
}
