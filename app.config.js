export default defineAppConfig({
    icon: {
        fallbackToApi: false,
        mode: 'svg',
    },
    ui: {
        colors: {
            primary: 'signal',
            neutral: 'stone',
        },
        icons: {
            arrowLeft: 'i-ph-arrow-left',
            arrowRight: 'i-ph-arrow-right',
            check: 'i-ph-check',
            chevronDoubleLeft: 'i-ph-caret-double-left',
            chevronDoubleRight: 'i-ph-caret-double-right',
            chevronDown: 'i-ph-caret-down',
            chevronLeft: 'i-ph-caret-left',
            chevronRight: 'i-ph-caret-right',
            chevronUp: 'i-ph-caret-up',
            close: 'i-ph-x',
            ellipsis: 'i-ph-dots-three',
            external: 'i-ph-arrow-up-right',
            file: 'i-ph-file',
            folder: 'i-ph-folder',
            folderOpen: 'i-ph-folder-open',
            loading: 'i-ph-circle-notch',
            minus: 'i-ph-minus',
            plus: 'i-ph-plus',
            search: 'i-ph-magnifying-glass',
            upload: 'i-ph-upload-simple',
        },
    },
});
