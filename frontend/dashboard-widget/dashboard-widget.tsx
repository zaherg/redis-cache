import { useEffect, useId, useMemo, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { check, Icon } from '@wordpress/icons';
import { ButtonLink } from '@wordpress/ui';

import { MetricsChart } from '@redis-cache/settings/components/metrics-chart';
import { MetricsKpiStrip } from '@redis-cache/settings/components/metrics-kpi-strip';
import { PowerOff } from '@redis-cache/settings/icons';
import type { RedisCacheWidget } from '@redis-cache/types/rediscache';
import { computeMetricSummary, computeMetrics, formatClockTime, type MetricName } from '@redis-cache/utils/charts';

export const DashboardWidget = ( { settings }: { settings: RedisCacheWidget } ) => {
    const [ metric, setMetric ] = useState< MetricName >( 'time' );
    const [ isVisible, setIsVisible ] = useState( false );
    const rootRef = useRef< HTMLDivElement >( null );
    const idPrefix = useId();
    const panelId = `${ idPrefix }-panel`;

    const isActive = settings.connection?.status === true;
    const rawSamples = window.rediscache_metrics || [];
    const buckets = useMemo( () => computeMetrics( rawSamples ), [ rawSamples ] );
    const summary = useMemo( () => computeMetricSummary( rawSamples, buckets ), [ rawSamples, buckets ] );

    useEffect( () => {
        const element = rootRef.current;
        if ( ! element ) {
            return;
        }

        const checkVisible = () => {
            const width = element.getBoundingClientRect().width;
            if ( width > 0 && element.getClientRects().length > 0 ) {
                setIsVisible( true );
            }
        };

        checkVisible();

        if ( typeof ResizeObserver === 'undefined' ) {
            return;
        }

        const observer = new ResizeObserver( ( entries ) => {
            const width = entries[ 0 ]?.contentRect.width ?? 0;
            if ( width > 0 ) {
                setIsVisible( true );
            }
        } );

        observer.observe( element );
        return () => observer.disconnect();
    }, [] );

    const windowMinutes = Math.max( 1, Math.round( ( settings.metrics?.minTime ?? 1800 ) / 60 ) );
    const windowLabel = sprintf(
        // translators: %d = Metrics lookback window in minutes.
        _n( 'Last %d min', 'Last %d min', windowMinutes, 'redis-cache' ),
        windowMinutes,
    );

    const hasChartData = buckets.length >= 2;
    const hasSummaryData = summary.sampleCount > 0;

    const latestClock =
        hasChartData && summary.lastTimestamp !== null
            ? formatClockTime( summary.lastTimestamp * 1000, settings.locale, settings.timezone )
            : null;

    const footerStatus = latestClock
        ? settings.isMultisite
            ? sprintf(
                  // translators: 1: Metrics window label, 2: Clock time of latest sample.
                  __( 'Connected (Network) · %1$s · as of %2$s', 'redis-cache' ),
                  windowLabel,
                  latestClock,
              )
            : sprintf(
                  // translators: 1: Metrics window label, 2: Clock time of latest sample.
                  __( 'Connected · %1$s · as of %2$s', 'redis-cache' ),
                  windowLabel,
                  latestClock,
              )
        : settings.isMultisite
          ? sprintf(
                // translators: %s = Metrics window label.
                __( 'Connected (Network) · %s', 'redis-cache' ),
                windowLabel,
            )
          : sprintf(
                // translators: %s = Metrics window label.
                __( 'Connected · %s', 'redis-cache' ),
                windowLabel,
            );

    const waitingMessage =
        summary.sampleCount > 0
            ? sprintf(
                  // translators: %d = Metrics lookback window in minutes.
                  _n(
                      'Samples are collected as pages load. Waiting for activity across at least 2 minutes in the last %d min.',
                      'Samples are collected as pages load. Waiting for activity across at least 2 minutes in the last %d min.',
                      windowMinutes,
                      'redis-cache',
                  ),
                  windowMinutes,
              )
            : sprintf(
                  // translators: %d = Metrics lookback window in minutes.
                  _n(
                      'Samples are collected as pages load. Waiting for activity in the last %d min.',
                      'Samples are collected as pages load. Waiting for activity in the last %d min.',
                      windowMinutes,
                      'redis-cache',
                  ),
                  windowMinutes,
              );

    return (
        <div ref={ rootRef } className="redis-widget redis-metrics-container">
            { ! isActive ? (
                <div className="redis-widget__empty">
                    <Icon icon={ PowerOff } size={ 32 } className="redis-widget__empty-icon" />
                    <h3>{ __( 'Not connected', 'redis-cache' ) }</h3>
                    <p>{ __( 'Enable the object cache to start recording metrics.', 'redis-cache' ) }</p>
                    <ButtonLink
                        className="redis-widget__cta"
                        href={ settings.links.settings }
                        variant="outline"
                        tone="brand"
                    >
                        { __( 'Open Redis Settings', 'redis-cache' ) }
                    </ButtonLink>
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
                        compact
                        interactive={ hasChartData }
                    />
                    { hasChartData ? (
                        isVisible ? (
                            <MetricsChart
                                metric={ metric }
                                settings={ settings }
                                metrics={ buckets }
                                height={ 170 }
                                tickAmount={ 3 }
                                showReadout={ false }
                                panelId={ panelId }
                                activeTabId={ `${ idPrefix }-tab-${ metric }` }
                            />
                        ) : (
                            <div id={ panelId } role="tabpanel" style={ { minHeight: 170 } } />
                        )
                    ) : (
                        <div id={ panelId } role="tabpanel" className="redis-metrics-waiting">
                            { waitingMessage }
                        </div>
                    ) }
                    <div className="redis-widget__footer">
                        <span className="redis-widget__status">
                            <Icon icon={ check } size={ 16 } />
                            <span>{ footerStatus }</span>
                        </span>
                        <a className="redis-widget__settings-link" href={ settings.links.settings }>
                            { __( 'Settings', 'redis-cache' ) }
                        </a>
                    </div>
                </>
            ) }
        </div>
    );
};
