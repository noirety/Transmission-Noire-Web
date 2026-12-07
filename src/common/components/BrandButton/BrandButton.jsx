import React from 'react'
import transmissionIcon from '../../assets/Transmission_icon.png'
import styles from './BrandButton.module.css'

export default function BrandButton({label, className}) {
    return (
        <button
            type="button"
            className={className ? `${styles.brandButton} ${className}` : styles.brandButton}
            aria-label={label}
            title={label}
            onClick={() => window.location.reload()}
        >
            <img src={transmissionIcon} width={30} height={30} alt=""/>
            <span>Transmission</span>
        </button>
    )
}
