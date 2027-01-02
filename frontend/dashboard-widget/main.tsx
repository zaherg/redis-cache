import domReady from '@wordpress/dom-ready';

import { DashboardWidget } from '@redis-cache/dashboard-widget/dashboard-widget';
import { render } from '@redis-cache/utils/render';

import '@redis-cache/dashboard-widget/style.css';

domReady( () => {
    const initialSettings = window.rediscache;
    if ( ! initialSettings ) {
        return;
    }

    const widget = document.getElementById( 'widget-redis-stats' );
    if ( widget ) {
        render( widget, <DashboardWidget settings={ initialSettings } /> );
    }
} );
