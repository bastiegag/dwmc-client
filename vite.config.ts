import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'
import path from 'path'
import { defineConfig, type Plugin } from 'vite'

const getMobileHttpsOptions = () => {
    const keyPath = path.resolve(import.meta.dirname, '.cert/key.pem')
    const certPath = path.resolve(import.meta.dirname, '.cert/cert.pem')
    const missingFiles = [keyPath, certPath].filter((filePath) => !existsSync(filePath))

    if (missingFiles.length > 0) {
        throw new Error(
            `Mobile HTTPS development requires local TLS certificates. Missing: ${missingFiles.join(', ')}. ` +
                'Create .cert/key.pem and .cert/cert.pem before running npm run dev:mobile; see docs/development.md#physical-mobile-device-testing.',
        )
    }

    return {
        key: readFileSync(keyPath),
        cert: readFileSync(certPath),
    }
}

const bundleModuleReportPlugin: Plugin = {
    name: 'bundle-module-report',
    apply: 'build',
    generateBundle(_options, bundle) {
        if (process.env.BUNDLE_PROFILE !== '1') return

        const modules = Object.values(bundle)
            .filter((output) => output.type === 'chunk')
            .map((chunk) => ({
                file: chunk.fileName,
                modules: Object.entries(chunk.modules).map(([id, module]) => {
                    const nodeModulesMarker = `${path.sep}node_modules${path.sep}`
                    const nodeModulesIndex = id.lastIndexOf(nodeModulesMarker)
                    const normalizedId =
                        nodeModulesIndex >= 0
                            ? `node_modules/${id
                                  .slice(nodeModulesIndex + nodeModulesMarker.length)
                                  .split(path.sep)
                                  .join('/')}`
                            : path.isAbsolute(id)
                              ? path
                                    .relative(import.meta.dirname, id)
                                    .split(path.sep)
                                    .join('/')
                              : id

                    return {
                        id: normalizedId,
                        renderedLength: module.renderedLength,
                    }
                }),
            }))

        this.emitFile({
            type: 'asset',
            fileName: '.vite/bundle-modules.json',
            source: JSON.stringify(modules),
        })
    },
}

export default defineConfig(({ command, isPreview, mode }) => {
    const isMobileDevelopment = command === 'serve' && !isPreview && mode === 'mobile'

    return {
        plugins: [
            react(),
            tailwindcss(),
            ...(process.env.BUNDLE_PROFILE === '1' ? [bundleModuleReportPlugin] : []),
        ],
        server: {
            open: true,
            ...(isMobileDevelopment ? { host: '0.0.0.0' } : {}),
            port: 5182,
            ...(isMobileDevelopment ? { https: getMobileHttpsOptions() } : {}),
            proxy: {
                '/api/v1': {
                    target: 'http://localhost:3000',
                    changeOrigin: true,
                    secure: false,
                },
            },
        },
        build: {
            chunkSizeWarningLimit: 500,
            rolldownOptions: {
                output: {
                    codeSplitting: {
                        groups: [
                            {
                                name: 'vendor',
                                test: /node_modules[\\/]/,
                                entriesAware: true,
                            },
                        ],
                    },
                },
            },
        },
        resolve: {
            alias: {
                '@': path.resolve(import.meta.dirname, './src'),
            },
        },
    }
})
