import {useState} from 'react'
import {persist} from '../workspace/preferences.js'

const preferenceKey = 'torrentAddPath'

export function useTorrentAddPath(defaultPath = '') {
    const [path, setPath] = useState(() => {
        const savedPath = persist.read(preferenceKey, '')
        return typeof savedPath === 'string' && savedPath.trim() ? savedPath : defaultPath
    })

    function changePath(next) {
        setPath(next)
        persist.write(preferenceKey, next.trim())
    }

    return [path, changePath]
}
