import { lazy, Suspense, useEffect, useMemo, useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { VisuallyHidden } from '@wordpress/ui';

import type { RedisCacheWidget, RedisMetric } from '@redis-cache/types/rediscache';
import {
    computeMetrics,
    formatClockTime,
    formatMetricValue,
    getChart,
    type MetricName,
    metricMeta,
    shouldShowProComparison,
} from '@redis-cache/utils/charts';

// Resolve externally supplied engines at DOM ready, not when the entry script loads.
const Chart = lazy( () => import( 'react-apexcharts' ) );

interface MetricsChartProps {
    metric: MetricName;
    settings: RedisCacheWidget;
    height?: number;
    tickAmount?: number;
    showReadout?: boolean;
    metrics?: readonly RedisMetric[];
    panelId?: string;
    activeTabId?: string;
}

export const MetricsChart = ( {
    metric,
    settings,
    height = 280,
    tickAmount = 4,
    showReadout = true,
    metrics: providedMetrics,
    panelId,
    activeTabId,
}: MetricsChartProps ) => {
    const plotRef = useRef< HTMLDivElement >( null );
    const samples = window.rediscache_metrics;
    const computedMetrics = useMemo( () => computeMetrics( samples || [] ), [ samples ] );
    const metrics = providedMetrics ?? computedMetrics;

    useEffect( () => {
        const element = plotRef.current;
        if ( ! element || typeof ResizeObserver === 'undefined' ) {
            return;
        }

        let lastWidth = element.getBoundingClientRect().width;
        let frameId = 0;

        const observer = new ResizeObserver( ( entries ) => {
            const width = entries[ 0 ]?.contentRect.width ?? 0;
            if ( width <= 0 || Math.abs( width - lastWidth ) < 1 ) {
                return;
            }

            lastWidth = width;
            window.cancelAnimationFrame( frameId );
            frameId = window.requestAnimationFrame( () => {
                window.dispatchEvent( new Event( 'resize' ) );
            } );
        } );

        observer.observe( element );

        return () => {
            window.cancelAnimationFrame( frameId );
            observer.disconnect();
        };
    }, [] );

    const { options, series } = useMemo(
        () =>
            getChart( metric, metrics, settings, {
                container: plotRef.current,
                tickAmount,
            } ),
        [ metric, metrics, settings, tickAmount ],
    );

    if ( ! window.ApexCharts ) {
        return <p>{ __( 'Charts are unavailable.', 'redis-cache' ) }</p>;
    }

    const latestBucket = metrics.length > 0 ? ( metrics[ metrics.length - 1 ] ?? null ) : null;
    const meta = metricMeta[ metric ];
    const showPro = shouldShowProComparison( metric, settings );
    const proLegendLabel = sprintf(
        // translators: %s = Product name (Object Cache Pro).
        __( '%s (illustrative)', 'redis-cache' ),
        settings.l10n.pro || 'Object Cache Pro',
    );
    const currentSwatchColor =
        settings.chartColor ||
        `var(--wp-admin-theme-color, var(--wpds-color-background-indicator-brand, ${ settings.isWp7 ? '#3858e9' : '#0096dd' }))`;

    const content = (
        <>
            { showReadout && (
                <div className="redis-chart-meta">
                    { showPro && (
                        <div className="redis-chart-legend">
                            <span className="redis-chart-legend__item">
                                <span
                                    className="redis-chart-legend__swatch"
                                    style={ { backgroundColor: currentSwatchColor } }
                                    aria-hidden="true"
                                />
                                <span>{ meta.label }</span>
                            </span>
                            <span className="redis-chart-legend__item">
                                <span
                                    className="redis-chart-legend__swatch redis-chart-legend__swatch--dashed"
                                    aria-hidden="true"
                                />
                                <span>{ proLegendLabel }</span>
                            </span>
                        </div>
                    ) }
                    <div className="redis-chart-readout">
                        { latestBucket && (
                            <span>
                                { __( 'Latest:', 'redis-cache' ) }{ ' ' }
                                <strong>
                                    { formatMetricValue( metric, latestBucket[ metric ], settings.locale, true ) }
                                </strong>{ ' ' }
                                { sprintf(
                                    // translators: %s = Formatted clock time in the site timezone.
                                    __( 'at %s', 'redis-cache' ),
                                    formatClockTime(
                                        latestBucket.timestamp * 1000,
                                        settings.locale,
                                        settings.timezone,
                                    ),
                                ) }
                            </span>
                        ) }
                    </div>
                </div>
            ) }
            <div
                ref={ plotRef }
                dir="ltr"
                className="redis-chart-plot"
                role="img"
                aria-label={ meta.label }
                style={ { minHeight: height } }
            >
                <Suspense fallback={ null }>
                    <Chart type="area" options={ options } series={ series } height={ height } width="100%" />
                </Suspense>
            </div>
            { metrics.length > 0 && (
                <VisuallyHidden>
                    <table>
                        <caption>{ meta.label }</caption>
                        <thead>
                            <tr>
                                <th scope="col">{ __( 'Time', 'redis-cache' ) }</th>
                                <th scope="col">{ meta.label }</th>
                            </tr>
                        </thead>
                        <tbody>
                            { metrics.map( ( bucket ) => (
                                <tr key={ bucket.timestamp }>
                                    <td>
                                        { formatClockTime(
                                            bucket.timestamp * 1000,
                                            settings.locale,
                                            settings.timezone,
                                        ) }
                                    </td>
                                    <td>{ formatMetricValue( metric, bucket[ metric ], settings.locale, true ) }</td>
                                </tr>
                            ) ) }
                        </tbody>
                    </table>
                </VisuallyHidden>
            ) }
        </>
    );

    if ( panelId ) {
        return (
            <div id={ panelId } role="tabpanel" aria-labelledby={ activeTabId }>
                { content }
            </div>
        );
    }

    return <div>{ content }</div>;
};
