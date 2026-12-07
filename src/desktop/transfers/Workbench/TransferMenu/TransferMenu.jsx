import React, {useEffect, useRef} from 'react'
import {Menu} from 'antd'
import styles from './TransferMenu.module.css'

export default function TransferMenu({menu, items, act, close}) {
    const menuRef = useRef(null)
    useEffect(() => {
        const el = menuRef.current,
            rect = el.getBoundingClientRect()
        el.style.left = Math.max(4, Math.min(menu.x, innerWidth - rect.width - 5)) + 'px'
        el.style.top = Math.max(4, Math.min(menu.y, innerHeight - rect.height - 5)) + 'px'
        el.querySelector('[role="menu"]')?.focus()

        function outside(e) {
            if (!el.contains(e.target) && !e.target.closest('.ant-menu-submenu-popup')) close()
        }

        const escape = (e) => {
            if (e.key === 'Escape') close()
        }
        document.addEventListener('pointerdown', outside)
        window.addEventListener('keydown', escape)
        return () => {
            document.removeEventListener('pointerdown', outside)
            window.removeEventListener('keydown', escape)
        }
    }, [menu, close])
    return (
        <div ref={menuRef} className={styles.contextMenu} style={{left: menu.x, top: menu.y}}>
            <Menu selectable={false} items={items} onClick={({key}) => act(key)}/>
        </div>
    )
}
