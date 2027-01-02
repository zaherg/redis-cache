import domReady from '@wordpress/dom-ready';

import { Dashboard } from '@redis-cache/settings/dashboard';
import { render } from '@redis-cache/utils/render';

import '@redis-cache/settings/style.css';

domReady( () => {
    const initialSettings = window.rediscache;
    if ( ! initialSettings ) {
        return;
    }

    const element = document.getElementById( 'redis-cache' );
    if ( element && 'isCacheDropinValid' in initialSettings ) {
        render( element, <Dashboard settings={ initialSettings } /> );
    }
} );
