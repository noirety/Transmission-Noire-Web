import {listArgs, TransmissionRPC} from './transmissionRpc.js'

const url =
    import.meta.env.VITE_RPC_PATH ||
    (location.pathname.includes('/web/') ? new URL('../rpc', location.href).pathname : '/transmission/rpc')
export const rpc = new TransmissionRPC(url)

let pendingStats

// Transmission keeps changes for 60 seconds. Leave time for the RPC to complete.
export const changeWindow = 40000

export async function loadWorkspace(cachedSession, previousListStarted) {
    const connectionRevision = rpc.connectionRevision
    const session = cachedSession ?? await rpc.call('session_get')
    const version = session.rpc_version ?? (rpc.modern ? 18 : 0)
    if (version < 15) throw new Error('Transmission RPC 15+ required')
    const listStarted = Date.now()
    const elapsed = listStarted - previousListStarted
    const incremental = elapsed >= 0 && elapsed < changeWindow
    const torrents = rpc.call('torrent_get', listArgs(version, incremental))
    const stats = pendingStats ??= rpc.call('session_stats').catch(() => undefined).finally(() => {
        pendingStats = null
    })
    const free = cachedSession ? undefined : rpc.call('free_space', {path: session.download_dir})
        .then((result) => result.size_bytes ?? null, () => null)
    const list = await torrents
    if (incremental && (connectionRevision !== rpc.connectionRevision ||
        Date.now() - previousListStarted >= 60000 || !Array.isArray(list?.removed))) {
        return loadWorkspace()
    }
    if (!Array.isArray(list?.torrents)) throw new Error('Missing torrent list in RPC response')
    return {session, list, stats, free, incremental, listStarted, connectionRevision: rpc.connectionRevision}
}
