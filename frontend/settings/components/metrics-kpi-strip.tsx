import { useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { VisuallyHidden } from '@wordpress/ui';
import type { KeyboardEvent } from 'react';

import {
    formatMetricValue,
    type MetricName,
    type MetricSummary,
    metricMeta,
    metricNames,
} from '@redis-cache/utils/charts';

interface MetricsKpiStripProps {
    metric: MetricName;
    onSelect: ( metric: MetricName ) => void;
    summary: MetricSummary;
    locale?: string;
    hasData: boolean;
    panelId: string;
    idPrefix: string;
    label?: string;
    compact?: boolean;
    interactive?: boolean;
}

export const MetricsKpiStrip = ( {
    metric,
    onSelect,
    summary,
    locale,
    hasData,
    panelId,
    idPrefix,
    label = __( 'Cache metrics', 'redis-cache' ),
    compact = false,
    interactive = true,
}: MetricsKpiStripProps ) => {
    const buttonRefs = useRef< Partial< Record< MetricName, HTMLButtonElement | null > > >( {} );

    const handleKeyDown = ( event: KeyboardEvent< HTMLButtonElement >, index: number ) => {
        const isRtl = document.dir === 'rtl';
        let nextIndex: number | null = null;

        if ( event.key === 'ArrowRight' ) {
            nextIndex = ( index + ( isRtl ? -1 : 1 ) + metricNames.length ) % metricNames.length;
        } else if ( event.key === 'ArrowLeft' ) {
            nextIndex = ( index + ( isRtl ? 1 : -1 ) + metricNames.length ) % metricNames.length;
        } else if ( event.key === 'Home' ) {
            nextIndex = 0;
        } else if ( event.key === 'End' ) {
            nextIndex = metricNames.length - 1;
        }

        if ( nextIndex === null ) {
            return;
        }

        const nextMetric = metricNames[ nextIndex ];
        if ( ! nextMetric ) {
            return;
        }

        event.preventDefault();
        onSelect( nextMetric );
        buttonRefs.current[ nextMetric ]?.focus();
    };

    const gridClassName = compact ? 'redis-kpi-grid redis-kpi-grid--compact' : 'redis-kpi-grid';

    const tiles = metricNames.map( ( name, index ) => {
        const meta = metricMeta[ name ];
        const rawValue = hasData ? summary.values[ name ] : null;
        const displayValue =
            rawValue !== null
                ? formatMetricValue( name, rawValue, locale )
                : compact
                  ? '--'
                  : __( 'No data', 'redis-cache' );
        const showAgg = ! compact && rawValue !== null;
        const valueClassName =
            rawValue === null ? 'redis-kpi-tile__value redis-kpi-tile__value--empty' : 'redis-kpi-tile__value';
        const accessibleLabel =
            rawValue !== null
                ? sprintf(
                      // translators: 1: Metric name, 2: Formatted value with unit, 3: Aggregation type (median or aggregate).
                      __( '%1$s, %2$s, %3$s', 'redis-cache' ),
                      meta.label,
                      displayValue,
                      meta.aggregationLabel,
                  )
                : sprintf(
                      // translators: %s = Metric name.
                      __( '%s, no data', 'redis-cache' ),
                      meta.label,
                  );
        const title =
            compact && rawValue !== null
                ? sprintf(
                      // translators: 1: Metric name, 2: Aggregation type (median or aggregate).
                      __( '%1$s (%2$s)', 'redis-cache' ),
                      meta.label,
                      meta.aggregationLabel,
                  )
                : undefined;

        const inner = (
            <>
                <span className="redis-kpi-tile__label">{ meta.label }</span>
                <span className={ valueClassName }>
                    { rawValue === null && compact ? (
                        <>
                            <span aria-hidden="true">--</span>
                            <VisuallyHidden>{ __( 'No data', 'redis-cache' ) }</VisuallyHidden>
                        </>
                    ) : (
                        displayValue
                    ) }
                </span>
                { showAgg && <span className="redis-kpi-tile__agg">{ meta.aggregationLabel }</span> }
            </>
        );

        if ( ! interactive ) {
            return (
                <div key={ name } className="redis-kpi-tile redis-kpi-tile--static" title={ title }>
                    { inner }
                </div>
            );
        }

        const isSelected = metric === name;

        return (
            <button
                key={ name }
                id={ `${ idPrefix }-tab-${ name }` }
                ref={ ( node ) => {
                    buttonRefs.current[ name ] = node;
                } }
                type="button"
                role="tab"
                className="redis-kpi-tile"
                aria-selected={ isSelected }
                aria-controls={ panelId }
                aria-label={ accessibleLabel }
                title={ title }
                tabIndex={ isSelected ? 0 : -1 }
                onClick={ () => onSelect( name ) }
                onKeyDown={ ( event ) => handleKeyDown( event, index ) }
            >
                { inner }
            </button>
        );
    } );

    if ( ! interactive ) {
        return <div className={ gridClassName }>{ tiles }</div>;
    }

    return (
        <div className={ gridClassName } role="tablist" aria-label={ label }>
            { tiles }
        </div>
    );
};
