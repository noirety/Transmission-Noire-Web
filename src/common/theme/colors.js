export const themeColors = {
    light: {
        canvas: '#F2F2F3',
        surface: '#FCFCFC',
        raised: '#FFFFFF',
        subtle: '#F7F7F8',
        header: '#EDEDEF',
        hover: '#E7E7E9',
        text: '#252527',
        muted: '#5E5E64',
        line: '#D9D9DC',
        controlBorder: '#86868C',
        primary: '#B40404',
        primaryHover: '#9F0808',
        primaryActive: '#850606',
        selected: '#FBE7E7',
        selectedHover: '#F6D9D9',
        onSolid: '#FFFFFF',
        info: '#4C5D6A',
        infoBg: '#EDF1F3',
        download: '#2563B8',
        upload: '#685473',
        success: '#236846',
        successBg: '#E8F3EC',
        warning: '#80520F',
        warningBg: '#FCF1DC',
        danger: '#A12C43',
        dangerBg: '#FBEAF0',
        shadow: '#25252726',
    },
    dark: {
        canvas: '#1B1B1D',
        surface: '#262628',
        raised: '#2D2D30',
        subtle: '#2B2B2D',
        header: '#303033',
        hover: '#38383B',
        text: '#F2F2F3',
        muted: '#B7B7BD',
        line: '#444447',
        controlBorder: '#818187',
        primary: '#FF7474',
        primaryHover: '#FF9292',
        primaryActive: '#F46565',
        selected: '#3C2527',
        selectedHover: '#4C2C30',
        onSolid: '#1B1B1D',
        info: '#B1C5D0',
        infoBg: '#2C353A',
        download: '#79B8FF',
        upload: '#CBB7D6',
        success: '#87D3A5',
        successBg: '#263A30',
        warning: '#F0BF75',
        warningBg: '#3C3225',
        danger: '#FF9DAE',
        dangerBg: '#422830',
        shadow: '#00000066',
    },
}

export function applyTheme(dark) {
    const root = document.documentElement
    const name = dark ? 'dark' : 'light'
    const colors = themeColors[name]
    root.dataset.theme = name
    for (const [key, value] of Object.entries(colors)) {
        const property = key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
        root.style.setProperty('--theme-' + property, value)
    }
    document.querySelector('meta[name="theme-color"]').content = colors.canvas
}
