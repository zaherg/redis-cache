import { escapeAttribute, escapeHTML } from '@wordpress/escape-html';
import { __ } from '@wordpress/i18n';
import type { ApexOptions } from 'apexcharts';

import type { RedisCacheWidget, RedisMetric } from '@redis-cache/types/rediscache';

export const metricNames = [ 'time', 'ratio', 'bytes', 'calls' ] as const;
export type MetricName = ( typeof metricNames )[ number ];

export type MetricAggregation = 'median' | 'aggregate';

export interface MetricMeta {
    label: string;
    aggregation: MetricAggregation;
    aggregationLabel: string;
}

export const metricMeta: Record< MetricName, MetricMeta > = {
    time: {
        label: __( 'Redis time', 'redis-cache' ),
        aggregation: 'median',
        aggregationLabel: __( 'median', 'redis-cache' ),
    },
    ratio: {
        label: __( 'Hit ratio', 'redis-cache' ),
        aggregation: 'aggregate',
        aggregationLabel: __( 'aggregate', 'redis-cache' ),
    },
    bytes: {
        label: __( 'Bytes / req', 'redis-cache' ),
        aggregation: 'median',
        aggregationLabel: __( 'median', 'redis-cache' ),
    },
    calls: {
        label: __( 'Calls / req', 'redis-cache' ),
        aggregation: 'median',
        aggregationLabel: __( 'median', 'redis-cache' ),
    },
};

export const metricLabels: Record< MetricName, string > = {
    time: metricMeta.time.label,
    ratio: metricMeta.ratio.label,
    bytes: metricMeta.bytes.label,
    calls: metricMeta.calls.label,
};

export interface MetricSummary {
    values: Record< MetricName, number | null >;
    sampleCount: number;
    firstTimestamp: number | null;
    lastTimestamp: number | null;
    coverageMinutes: number;
    latestBucket: RedisMetric | null;
}

export interface ChartConfig {
    container?: HTMLElement | null;
    tickAmount?: number;
}

const median = ( values: number[] ): number => {
    const sorted = [ ...values ].sort( ( a, b ) => a - b );
    const lower = sorted[ Math.floor( ( sorted.length - 1 ) / 2 ) ];
    const upper = sorted[ Math.floor( sorted.length / 2 ) ];
    if ( lower === undefined || upper === undefined ) {
        throw new Error( 'Cannot calculate the median of an empty metrics bucket.' );
    }
    return ( lower + upper ) / 2;
};

const normalizeLocale = ( locale?: string ): string | undefined => {
    if ( ! locale ) {
        return undefined;
    }

    const candidate = locale.replace( /_/g, '-' );

    try {
        return Intl.NumberFormat.supportedLocalesOf( [ candidate ] )[ 0 ];
    } catch {
        return undefined;
    }
};

const parseOffsetMinutes = ( timezone?: string ): number | null => {
    if ( ! timezone ) {
        return 0;
    }

    const match = /^([+-])(\d{1,2}):(\d{2})$/.exec( timezone.trim() );
    if ( ! match ) {
        return null;
    }

    const sign = match[ 1 ] === '-' ? -1 : 1;
    const hours = Number( match[ 2 ] );
    const minutes = Number( match[ 3 ] );

    return sign * ( hours * 60 + minutes );
};

export const formatClockTime = ( timestampMs: number, locale?: string, timezone?: string ): string => {
    const loc = normalizeLocale( locale );
    const offsetMinutes = parseOffsetMinutes( timezone );

    if ( offsetMinutes !== null ) {
        const shifted = new Date( timestampMs + offsetMinutes * 60 * 1000 );
        try {
            return new Intl.DateTimeFormat( loc, {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
                timeZone: 'UTC',
            } ).format( shifted );
        } catch {
            return shifted.toISOString().slice( 11, 16 );
        }
    }

    try {
        return new Intl.DateTimeFormat( loc, {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: timezone || 'UTC',
        } ).format( new Date( timestampMs ) );
    } catch {
        return new Date( timestampMs ).toISOString().slice( 11, 16 );
    }
};

const formatNumber = ( value: number, locale: string | undefined, maximumFractionDigits: number ): string => {
    const loc = normalizeLocale( locale );

    try {
        return new Intl.NumberFormat( loc, { maximumFractionDigits } ).format( value );
    } catch {
        return String( Number( value.toFixed( maximumFractionDigits ) ) );
    }
};

const formatBytes = ( value: number, locale?: string ): string => {
    const units = [ 'B', 'KB', 'MB', 'GB', 'TB' ];
    const unit =
        value <= 0
            ? 0
            : Math.min( units.length - 1, Math.max( 0, Math.floor( Math.log( value ) / Math.log( 1024 ) ) ) );
    const scaled = value / 1024 ** unit;
    const decimals = unit < 2 ? 0 : 2;

    return `${ formatNumber( scaled, locale, decimals ) } ${ units[ unit ] }`;
};

export const formatMetricValue = ( name: MetricName, value: number, locale?: string, precise = false ): string => {
    if ( name === 'bytes' ) {
        return formatBytes( value, locale );
    }

    if ( name === 'time' ) {
        const decimals = precise ? 2 : value < 10 ? 1 : 0;
        return `${ formatNumber( value, locale, decimals ) } ms`;
    }

    if ( name === 'ratio' ) {
        const decimals = precise ? 2 : 1;
        return `${ formatNumber( value, locale, decimals ) }%`;
    }

    return formatNumber( Math.round( value ), locale, 0 );
};

export const computeMetrics = ( samples: readonly RedisMetric[] ): RedisMetric[] => {
    const minutes = new Map< number, RedisMetric[] >();

    for ( const sample of samples ) {
        if ( ! [ sample.timestamp, ...metricNames.map( ( name ) => sample[ name ] ) ].every( Number.isFinite ) ) {
            throw new Error( 'Invalid Redis metrics: expected finite numeric measurements.' );
        }
        const minute = Math.floor( sample.timestamp / 60 ) * 60;
        const bucket = minutes.get( minute ) || [];
        bucket.push( sample );
        minutes.set( minute, bucket );
    }

    if ( minutes.size < 2 ) {
        return [];
    }

    return [ ...minutes.entries() ]
        .sort( ( [ a ], [ b ] ) => a - b )
        .map( ( [ timestamp, bucketSamples ] ) => ( {
            timestamp,
            time: median( bucketSamples.map( ( sample ) => sample.time ) ) * 1000,
            ratio: median( bucketSamples.map( ( sample ) => sample.ratio ) ),
            bytes: median( bucketSamples.map( ( sample ) => sample.bytes ) ),
            calls: median( bucketSamples.map( ( sample ) => sample.calls ) ),
        } ) );
};

export const computeMetricSummary = (
    rawSamples: readonly RedisMetric[],
    buckets: readonly RedisMetric[],
): MetricSummary => {
    const validSamples = rawSamples.filter( ( sample ) =>
        [ sample.timestamp, ...metricNames.map( ( name ) => sample[ name ] ) ].every( Number.isFinite ),
    );

    const firstBucket = buckets[ 0 ] ?? null;
    const latestBucket = buckets.length > 0 ? ( buckets[ buckets.length - 1 ] ?? null ) : null;
    const firstTimestamp = firstBucket ? firstBucket.timestamp : null;
    const lastTimestamp = latestBucket ? latestBucket.timestamp : null;
    const coverageMinutes =
        firstTimestamp !== null && lastTimestamp !== null
            ? Math.max( 1, Math.round( ( lastTimestamp - firstTimestamp ) / 60 ) )
            : 0;

    if ( validSamples.length === 0 ) {
        return {
            values: { time: null, ratio: null, bytes: null, calls: null },
            sampleCount: 0,
            firstTimestamp,
            lastTimestamp,
            coverageMinutes,
            latestBucket,
        };
    }

    let hasHitMissCounts = false;
    let totalHits = 0;
    let totalMisses = 0;

    for ( const sample of validSamples ) {
        if (
            typeof sample.hits === 'number' &&
            Number.isFinite( sample.hits ) &&
            typeof sample.misses === 'number' &&
            Number.isFinite( sample.misses )
        ) {
            hasHitMissCounts = true;
            totalHits += sample.hits;
            totalMisses += sample.misses;
        }
    }

    const ratio =
        hasHitMissCounts && totalHits + totalMisses > 0
            ? ( totalHits / ( totalHits + totalMisses ) ) * 100
            : median( validSamples.map( ( sample ) => sample.ratio ) );

    return {
        values: {
            time: median( validSamples.map( ( sample ) => sample.time ) ) * 1000,
            ratio,
            bytes: median( validSamples.map( ( sample ) => sample.bytes ) ),
            calls: median( validSamples.map( ( sample ) => sample.calls ) ),
        },
        sampleCount: validSamples.length,
        firstTimestamp,
        lastTimestamp,
        coverageMinutes,
        latestBucket,
    };
};

const readCssVar = ( styles: CSSStyleDeclaration, name: string ): string => styles.getPropertyValue( name ).trim();

export const shouldShowProComparison = ( name: MetricName, settings: RedisCacheWidget ): boolean =>
    ! settings.disableProBanner && name !== 'ratio';

export const getChart = (
    name: MetricName,
    metrics: readonly RedisMetric[],
    settings: RedisCacheWidget,
    config?: ChartConfig,
) => {
    const styles = getComputedStyle( config?.container ?? document.body );
    const color =
        settings.chartColor ||
        readCssVar( styles, '--wp-admin-theme-color' ) ||
        readCssVar( styles, '--wpds-color-background-indicator-brand' ) ||
        ( settings.isWp7 ? '#3858e9' : '#0096dd' );
    const mutedText = readCssVar( styles, '--wpds-color-foreground-content-neutral-weak' ) || '#6e6e6e';
    const gridColor = readCssVar( styles, '--wpds-color-stroke-surface-neutral' ) || '#dbdbdb';

    const showPro = shouldShowProComparison( name, settings );
    const label = metricMeta[ name ].label;
    const proLabel = settings.l10n.pro || 'Object Cache Pro';
    const data = metrics.map( ( metric ): [ number, number ] => [ metric.timestamp * 1000, metric[ name ] ] );
    const series: ApexAxisChartSeries = [ { name: label, data } ];

    if ( showPro ) {
        series.push( {
            name: proLabel,
            data: data.map( ( [ timestamp, value ] ) => [
                timestamp,
                name === 'time'
                    ? value * 0.5
                    : name === 'bytes'
                      ? value * 0.3
                      : Math.min( value, Math.round( value / 50 ) + 5 ),
            ] ),
        } );
    }

    const options: ApexOptions = {
        chart: {
            toolbar: { show: false },
            zoom: { enabled: false },
            animations: { enabled: false },
        },
        noData: {
            text: settings.connection.status === true ? settings.l10n.no_data : settings.l10n.no_cache,
            align: 'center',
            verticalAlign: 'middle',
            offsetY: -12,
            style: { color: mutedText, fontSize: '13px', fontFamily: 'inherit' },
        },
        stroke: showPro ? { width: [ 2, 2 ], curve: 'smooth', dashArray: [ 0, 6 ] } : { width: 2, curve: 'smooth' },
        markers: { size: 0, hover: { size: 5 } },
        colors: showPro ? [ color, mutedText ] : [ color ],
        dataLabels: { enabled: false },
        legend: { show: false },
        grid: {
            borderColor: gridColor,
        },
        fill: {
            type: showPro ? [ 'gradient', 'solid' ] : 'gradient',
            colors: showPro ? [ color, 'transparent' ] : [ color ],
            opacity: showPro ? [ 1, 0 ] : 1,
            gradient: {
                shadeIntensity: 0,
                opacityFrom: 0.24,
                opacityTo: 0.02,
            },
        },
        xaxis: {
            type: 'datetime',
            labels: {
                // biome-ignore lint/style/useNamingConvention: ApexCharts option name.
                datetimeUTC: false,
                style: { colors: mutedText, fontSize: '12px', fontFamily: 'inherit' },
                formatter: ( value, timestamp ) =>
                    formatClockTime( Number( timestamp ?? value ), settings.locale, settings.timezone ),
            },
            tooltip: { enabled: false },
        },
        yaxis: {
            tickAmount: config?.tickAmount ?? 4,
            min: 0,
            ...( name === 'ratio' ? { max: 100 } : {} ),
            labels: {
                style: { colors: mutedText, fontSize: '12px', fontFamily: 'inherit' },
                formatter: ( value ) => formatMetricValue( name, value, settings.locale ),
            },
        },
        tooltip: {
            enabled: true,
            shared: true,
            intersect: false,
            custom: ( { dataPointIndex }: { dataPointIndex: number } ) => {
                const point = data[ dataPointIndex ];
                if ( ! point ) {
                    return '';
                }
                const title = formatClockTime( point[ 0 ], settings.locale, settings.timezone );
                const formatted = formatMetricValue( name, point[ 1 ], settings.locale, true );
                if ( ! showPro ) {
                    return (
                        `<div class="redis-inline-tooltip">` +
                        `<span>${ escapeHTML( title ) }</span> ` +
                        `<strong>${ escapeHTML( formatted ) }</strong>` +
                        `</div>`
                    );
                }

                return (
                    `<div class="redis-inline-tooltip redis-inline-tooltip--multi">` +
                    `<div class="redis-inline-tooltip__time">${ escapeHTML( title ) }</div>` +
                    `<div class="redis-inline-tooltip__row">` +
                    `<span class="redis-inline-tooltip__swatch" style="background-color: ${ escapeAttribute( color ) };"></span>` +
                    `<span>${ escapeHTML( label ) }:</span> ` +
                    `<strong>${ escapeHTML( formatted ) }</strong>` +
                    `</div>` +
                    `<div class="redis-inline-tooltip__row">` +
                    `<span class="redis-inline-tooltip__swatch redis-inline-tooltip__swatch--dashed" style="border-color: ${ escapeAttribute( mutedText ) };"></span>` +
                    `<span>${ escapeHTML( proLabel ) }</span>` +
                    `</div>` +
                    `</div>`
                );
            },
        },
    };

    return { options, series };
};
