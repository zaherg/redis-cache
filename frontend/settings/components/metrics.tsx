import { useEffect, useId, useMemo, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Card } from '@wordpress/ui';

import { MetricsChart } from '@redis-cache/settings/components/metrics-chart';
import { MetricsInactive } from '@redis-cache/settings/components/metrics-images';
import { MetricsKpiStrip } from '@redis-cache/settings/components/metrics-kpi-strip';
import type { RedisCache } from '@redis-cache/types/rediscache';
import { computeMetricSummary, computeMetrics, formatClockTime, type MetricName } from '@redis-cache/utils/charts';

const { Root, Title, Header, Content } = Card;

export const Metrics = ( { settings }: { settings: RedisCache } ) => {
    const [ metric, setMetric ] = useState< MetricName >( 'time' );
    const [ isCompact, setIsCompact ] = useState( false );
    const containerRef = useRef< HTMLDivElement >( null );
    const idPrefix = useId();
    const panelId = `${ idPrefix }-panel`;

    const isActive = settings.connection?.status === true;
    const rawSamples = window.rediscache_metrics || [];
    const buckets = useMemo( () => computeMetrics( rawSamples ), [ rawSamples ] );
    const summary = useMemo( () => computeMetricSummary( rawSamples, buckets ), [ rawSamples, buckets ] );

    useEffect( () => {
        const element = containerRef.current;
        if ( ! element || typeof ResizeObserver === 'undefined' ) {
            return;
        }

        const updateSize = ( width: number ) => {
            setIsCompact( width < 560 );
        };

        updateSize( element.getBoundingClientRect().width );

        const observer = new ResizeObserver( ( entries ) => {
            const width = entries[ 0 ]?.contentRect.width ?? 0;
            if ( width > 0 ) {
                updateSize( width );
            }
        } );

        observer.observe( element );
        return () => observer.disconnect();
    }, [] );

    const hasChartData = buckets.length >= 2;
    const hasSummaryData = summary.sampleCount > 0;
    const windowMinutes = Math.max( 1, Math.round( ( settings.metrics?.minTime ?? 3600 ) / 60 ) );

    const coverageLabel =
        hasChartData && summary.firstTimestamp !== null && summary.lastTimestamp !== null
            ? sprintf(
                  // translators: 1: First bucket clock time, 2: Last bucket clock time, 3: Localized duration string.
                  __( '%1$s - %2$s · %3$s', 'redis-cache' ),
                  formatClockTime( summary.firstTimestamp * 1000, settings.locale, settings.timezone ),
                  formatClockTime( summary.lastTimestamp * 1000, settings.locale, settings.timezone ),
                  sprintf(
                      // translators: %d = Number of minutes covered by the metrics chart.
                      _n( '%d min', '%d min', summary.coverageMinutes, 'redis-cache' ),
                      summary.coverageMinutes,
                  ),
              )
            : sprintf(
                  // translators: %d = Configured metrics window in minutes.
                  _n( 'Last %d min', 'Last %d min', windowMinutes, 'redis-cache' ),
                  windowMinutes,
              );

    return (
        <Root className="metrics-card">
            <Header className="metrics-card__header">
                <Title>
                    <h2>{ __( 'Cache activity', 'redis-cache' ) }</h2>
                </Title>
                { settings.isMetricsEnabled && isActive && (
                    <span className="metrics-card__coverage">
                        <bdi dir="ltr">{ coverageLabel }</bdi>
                    </span>
                ) }
            </Header>
            <Content className="metrics-card__content">
                <div ref={ containerRef } className="redis-metrics-container">
                    { ! settings.isMetricsEnabled ? (
                        <div className="metrics-card__empty">
                            <MetricsInactive />
                            <h3>{ __( 'Metrics disabled', 'redis-cache' ) }</h3>
                            <p>
                                { __( 'Metric collection is disabled via WP_REDIS_DISABLE_METRICS.', 'redis-cache' ) }
                            </p>
                        </div>
                    ) : ! isActive ? (
                        <div className="metrics-card__empty">
                            <MetricsInactive />
                            <h3>{ __( 'No data available', 'redis-cache' ) }</h3>
                            <p>{ __( 'Enable object cache to collect data.', 'redis-cache' ) }</p>
                            <p className="metrics-card__hint">
                                { __( 'Activity will appear after requests have been recorded.', 'redis-cache' ) }
                            </p>
                        </div>
                    ) : (
                        <>
                            <MetricsKpiStrip
                                metric={ metric }
                                onSelect={ setMetric }
                                summary={ summary }
                                locale={ settings.locale }
                                hasData={ hasSummaryData }
                                panelId={ panelId }
                                idPrefix={ idPrefix }
                                interactive={ hasChartData }
                            />
                            { hasChartData ? (
                                <MetricsChart
                                    metric={ metric }
                                    settings={ settings }
                                    metrics={ buckets }
                                    height={ isCompact ? 200 : 280 }
                                    tickAmount={ isCompact ? 3 : 4 }
                                    showReadout
                                    panelId={ panelId }
                                    activeTabId={ `${ idPrefix }-tab-${ metric }` }
                                />
                            ) : (
                                <div id={ panelId } role="tabpanel" className="redis-metrics-waiting">
                                    { summary.sampleCount > 0
                                        ? __(
                                              'Samples are collected as pages load. At least 2 distinct minutes of activity are required to draw the chart.',
                                              'redis-cache',
                                          )
                                        : __(
                                              'Samples are collected as pages load. Waiting for recorded activity in this window.',
                                              'redis-cache',
                                          ) }
                                </div>
                            ) }
                        </>
                    ) }
                </div>
            </Content>
        </Root>
    );
};
