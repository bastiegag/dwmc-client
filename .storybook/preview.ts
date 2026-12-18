/// <reference types="vite/client" />

import '../src/styles/globals.css'

import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/react'
import { mswLoader } from 'msw-storybook-addon/csf3'

const preview: Preview = {
    initialGlobals: {
        theme: 'light',
    },
    decorators: [
        withThemeByClassName({
            themes: {
                light: '',
                dark: 'dark',
            },
            defaultTheme: 'light',
            parentSelector: 'html',
        }),
    ],
    loaders: [mswLoader()],
    parameters: {
        options: {
            storySort: {
                method: 'alphabetical',
                order: [
                    'Design System',
                    [
                        'Foundations',
                        'Primitives',
                        [
                            'Actions',
                            'Forms',
                            'Layout',
                            'Navigation',
                            'Overlays',
                            'Feedback',
                            'Data Display',
                            'Disclosure',
                        ],
                        'Form Fields',
                        'Patterns',
                        'Product',
                    ],
                ],
            },
        },
        backgrounds: { disable: true },
        layout: 'centered',
        viewport: {
            options: {
                smallMobile: {
                    name: 'Small mobile',
                    styles: { width: '320px', height: '640px' },
                    type: 'mobile',
                },
                largeMobile: {
                    name: 'Large mobile',
                    styles: { width: '430px', height: '932px' },
                    type: 'mobile',
                },
                tablet: {
                    name: 'Tablet',
                    styles: { width: '768px', height: '1024px' },
                    type: 'tablet',
                },
                desktop: {
                    name: 'Desktop',
                    styles: { width: '1280px', height: '800px' },
                    type: 'desktop',
                },
            },
        },
        controls: {
            matchers: {
                color: /(background|color)$/i,
                date: /Date$/i,
            },
        },
        docs: {
            codePanel: true,
            source: {
                type: 'dynamic',
            },
        },
    },
}

export default preview
