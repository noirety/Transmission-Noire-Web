import {validTrackers} from '../transfers/validation.js'
import {settingsSchema} from './settingsSchema.js'

const isNonnegativeInteger = (value) => Number.isInteger(value) && value >= 0

function validSetting(key, type, value) {
    if (key === 'peer_port') return Number.isInteger(value) && value >= 1 && value <= 65535
    if (key === 'seed_ratio_limit') return Number.isFinite(value) && value >= 0
    if (key === 'default_trackers') return typeof value === 'string' && validTrackers(value)
    if (key === 'blocklist_url') {
        if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return false
        try {
            return !!new URL(value).hostname
        } catch {
            return false
        }
    }
    if (type === 'number') return isNonnegativeInteger(value)
    if (type === 'text') return typeof value === 'string' && !!value.trim()
    if (type === 'switch') return typeof value === 'boolean'
    return true
}

export function getSessionSettingsChanges(base, draft, sections = Object.keys(settingsSchema)) {
    const changes = {}
    for (const section of sections) {
        for (const [key, type, parent] of settingsSchema[section]) {
            if (!Object.hasOwn(base, key) || (parent && !draft[parent])) continue
            const value = draft[key]
            const changed = value !== base[key]
            const newlyEnabled = parent && !base[parent]
            if ((changed || newlyEnabled) && !validSetting(key, type, value)) {
                return {invalid: {section, key}}
            }
            if (changed) changes[key] = value
        }
    }
    return {changes, retestPort: 'peer_port' in changes || 'port_forwarding_enabled' in changes}
}

const speedSettings = {
    speed_limit_down: 'number',
    speed_limit_down_enabled: 'boolean',
    speed_limit_up: 'number',
    speed_limit_up_enabled: 'boolean',
    alt_speed_down: 'number',
    alt_speed_up: 'number',
    alt_speed_time_enabled: 'boolean',
    alt_speed_time_begin: 'number',
    alt_speed_time_end: 'number',
    alt_speed_time_day: 'number',
}

export function getSpeedLimitChanges(base, draft) {
    const changes = {}
    for (const [key, type] of Object.entries(speedSettings)) {
        if (!Object.hasOwn(base, key) || draft[key] === base[key]) continue
        const value = draft[key]
        const valid = type === 'number' ? isNonnegativeInteger(value) : typeof value === 'boolean'
        if (!valid) return {invalid: key}
        changes[key] = value
    }
    return {changes}
}

export async function saveSessionChanges(rpc, write, changes, success) {
    if (!Object.keys(changes).length) return true
    return write(() => rpc.call('session_set', changes), success)
}
