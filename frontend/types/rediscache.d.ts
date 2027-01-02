interface RedisDiagnostics {
    hasPassword: boolean;
    username?: string | null;
    host?: string;
    path?: string;
    port?: number | string;
    database?: number | string;
    timeout?: number | string;
    read_timeout?: number | string;
    retry_interval?: number | string;
    cluster?: string[];
    shards?: string[];
    servers?: string[];
}

export type RedisCacheAction = 'enable-cache' | 'disable-cache' | 'flush-cache' | 'update-dropin';

export type RedisCacheActions = Record< RedisCacheAction, string >;

export interface RedisMetric {
    timestamp: number;
    time: number;
    bytes: number;
    ratio: number;
    calls: number;
    hits?: number;
    misses?: number;
}

export interface RedisCacheWidget {
    isWp7: boolean;
    isMultisite: boolean;
    locale: string;
    timezone: string;
    chartColor: string | null;
    disableProBanner: boolean;
    isMetricsEnabled: boolean;
    l10n: {
        time: string;
        bytes: string;
        ratio: string;
        calls: string;
        no_data: string;
        no_cache: string;
        pro: string;
    };
    links: {
        settings: string;
    };
    metrics?: {
        minTime: number;
    };
    connection: {
        status: boolean | null;
    };
}

export interface RedisCache extends RedisCacheWidget {
    phpVersion: string;
    phpredisVersion: string | null;
    isPhp7: boolean;
    isPhpredis311: boolean;
    isPhpredisInstalled: boolean;
    isRelayInstalled: boolean;
    isRedisDisabled: boolean;
    isDropinPresent: boolean;
    isCacheDropinValid: boolean;
    isDropinOutdated: boolean;
    pluginVersion: string;
    cacheErrorsCount: number;
    links: RedisCacheWidget[ 'links' ] & {
        objectCachePro: string;
    };
    connection: RedisCacheWidget[ 'connection' ] & {
        getStatus: string;
        clientName: string | null;
        prefix: string | null;
        maxTtl: number | string | null;
        version: string | null;
        connection: boolean;
        connectionError: string | null;
        filesystemAllowed: boolean;
        filesystemWritable: boolean;
        filesystemError: string | null;
        diagnostics: RedisDiagnostics | null;
    };
    actions?: RedisCacheActions;
    diagnosticsReport?: string;
}

export interface RedisCacheAdminBar {
    ajaxurl: string;
    nonce: string;
    l10n: {
        flushing: string;
        flushFailed: string;
    };
}

declare global {
    interface Window {
        ajaxurl: string;
        rediscache?: RedisCache | RedisCacheWidget;
        rediscache_metrics?: RedisMetric[];
        rediscache_admin_bar?: RedisCacheAdminBar;
        // biome-ignore lint/style/useNamingConvention: ApexCharts defines this browser global.
        ApexCharts?: typeof import('apexcharts').default;
    }
}
