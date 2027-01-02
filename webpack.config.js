import { dirname, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import purgeCss from '@fullhuman/postcss-purgecss';
import defaultConfig from '@wordpress/scripts/config/webpack.config.js';
import postcssNesting from 'postcss-nesting';
import purgeCssWordpress from 'purgecss-with-wordpress';
import { WebpackManifestPlugin } from 'webpack-manifest-plugin';

const __dir = dirname( fileURLToPath( import.meta.url ) );
const isProduction = process.env.NODE_ENV === 'production';
const maxBundleSize = 768 * 1024;

const purgeOptions = {
    content: [ resolve( __dir, 'frontend/**/*.{js,jsx,ts,tsx}' ) ],
    safelist: {
        standard: [
            ...purgeCssWordpress.safelist,
            'dashboard_rediscache',
            'inside',
            'active',
            'wpadminbar',
            'mobile',
            'wp-admin-bar-redis-cache',
            /^ab-/,
            /^redis-cache-/,
            /^components-/,
            /^apexcharts-/,
        ],
    },
};

// PostCSS: flatten nesting and purge right after postcss-import (or first if it isn't configured).
function withExtraPostcssPlugins( loader ) {
    const postcssOptions = loader.options?.postcssOptions;
    if ( ! postcssOptions ) return loader;

    const plugins = [ ...postcssOptions.plugins ];
    const importIndex = plugins.findIndex( ( plugin ) => plugin.postcssPlugin === 'postcss-import' );
    plugins.splice( importIndex + 1, 0, postcssNesting(), ...( isProduction ? [ purgeCss( purgeOptions ) ] : [] ) );

    return { ...loader, options: { ...loader.options, postcssOptions: { ...postcssOptions, plugins } } };
}

// Manifest read by Plugin::enqueue_admin_scripts(): asset paths plus each entry's scripts in load order.
function generateManifest( seed, files, entrypoints ) {
    const assets = { ...seed };

    for ( const file of files ) {
        const path = posix.normalize( file.path );
        const name = path.endsWith( '.css' ) ? posix.relative( 'dist', path ) : posix.normalize( file.name );
        assets[ name ] = path;
    }

    const entries = Object.entries( entrypoints ).map( ( [ name, filenames ] ) => [
        name,
        {
            assets: filenames.filter( ( file ) => file.endsWith( '.asset.php' ) ),
            scripts: filenames.filter( ( file ) => file.endsWith( '.js' ) ),
        },
    ] );

    return { assets, entrypoints: Object.fromEntries( entries ) };
}

export default {
    ...defaultConfig,
    module: {
        ...defaultConfig.module,
        rules: defaultConfig.module.rules.map( ( rule ) =>
            Array.isArray( rule.use ) ? { ...rule, use: rule.use.map( withExtraPostcssPlugins ) } : rule,
        ),
    },
    externals: {
        ...defaultConfig.externals,
        apexcharts: 'window.ApexCharts',
    },
    entry: {
        settings: resolve( __dir, 'frontend/settings/main.tsx' ),
        'dashboard-widget': resolve( __dir, 'frontend/dashboard-widget/main.tsx' ),
        notices: {
            import: resolve( __dir, 'frontend/notices/main.ts' ),
            runtime: false,
        },
        'admin-bar': {
            import: resolve( __dir, 'frontend/admin-bar/main.ts' ),
            runtime: false,
        },
        // Standalone engine exposing window.ApexCharts, so WP_REDIS_LOAD_APEXCHARTS can opt out.
        charts: {
            import: resolve( __dir, 'node_modules/apexcharts/dist/apexcharts.esm.js' ),
            runtime: false,
            library: { name: 'ApexCharts', type: 'window', export: 'default' },
        },
    },
    output: {
        ...defaultConfig.output,
        path: resolve( __dir, 'public/dist' ),
        clean: { keep: /^\.gitignore$/ },
        chunkFilename: '[name].js',
        publicPath: 'auto',
    },
    plugins: [
        ...defaultConfig.plugins,
        new WebpackManifestPlugin( { fileName: 'manifest.json', generate: generateManifest, publicPath: 'dist/' } ),
    ],
    performance: {
        ...defaultConfig.performance,
        maxAssetSize: maxBundleSize,
        maxEntrypointSize: maxBundleSize,
    },
    optimization: {
        ...defaultConfig.optimization,
        runtimeChunk: 'single',
        splitChunks: {
            ...defaultConfig.optimization.splitChunks,
            cacheGroups: {
                ...defaultConfig.optimization.splitChunks.cacheGroups,
                style: {
                    ...defaultConfig.optimization.splitChunks.cacheGroups.style,
                    chunks: ( chunk ) =>
                        chunk.name !== 'admin-bar' && chunk.name !== 'settings' && chunk.name !== 'dashboard-widget',
                    // Keep split style chunks from clashing with JS entry names.
                    name: ( _, chunks ) => `./${ chunks[ 0 ].name }`,
                },
                defaultVendors: {
                    test: /[\\/]node_modules[\\/]/,
                    chunks: ( chunk ) =>
                        chunk.name !== 'charts' && chunk.name !== 'notices' && chunk.name !== 'admin-bar',
                    type: /^javascript/,
                    name: 'vendors',
                    enforce: true,
                },
            },
        },
    },
    resolve: {
        ...defaultConfig.resolve,
        alias: {
            ...defaultConfig.resolve.alias,
            '@redis-cache': resolve( __dir, 'frontend' ),
        },
    },
};
