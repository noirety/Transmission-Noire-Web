import React from 'react'
import {Empty} from 'antd-mobile'

export function NoItems({children}) {
    return <Empty description={children}/>
}
