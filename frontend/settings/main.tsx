import domReady from '@wordpress/dom-ready';

import { DashboardWidget } from '@redis-cache/settings/components/dashboard-widget';
import { Dashboard } from '@redis-cache/settings/dashboard';
import { render } from '@redis-cache/utils/render';

import '@redis-cache/settings/style.css';

domReady( () => {
    const initialSettings = window.rediscache;
    if ( ! initialSettings ) return;

    const element = document.getElementById( 'redis-cache' );
    if ( element ) {
        if ( 'isCacheDropinValid' in initialSettings ) {
            render( element, <Dashboard settings={ initialSettings } /> );
        }
        return;
    }

    const widget = document.getElementById( 'widget-redis-stats' );
    if ( widget ) {
        render( widget, <DashboardWidget settings={ initialSettings } /> );
    }
} );
