import {useState} from 'react'
import {persist} from './preferences.js'

export function usePreference(key, initial) {
    const [value, setValue] = useState(() => persist.read(key, initial))
    return [
        value,
        (next) => {
            setValue(next)
            return persist.write(key, next)
        },
    ]
}
