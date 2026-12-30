import domReady from '@wordpress/dom-ready';

import { DashboardWidget } from '@redis-cache/settings/components/dashboard-widget';
import { Dashboard } from '@redis-cache/settings/dashboard';
import { SettingsContextProvider } from '@redis-cache/settings/data/settings';
import { render } from '@redis-cache/utils/render';

import '@redis-cache/settings/style.css';

domReady( () => {
    const initialSettings = window.rediscache;
    if ( ! initialSettings ) return;

    const element = document.getElementById( 'redis-cache' );
    if ( element ) {
        render(
            element,
            <SettingsContextProvider initialSettings={ initialSettings }>
                <Dashboard />
            </SettingsContextProvider>,
        );
        return;
    }

    const widget = document.getElementById( 'widget-redis-stats' );
    if ( widget ) {
        render(
            widget,
            <SettingsContextProvider initialSettings={ initialSettings }>
                <DashboardWidget />
            </SettingsContextProvider>,
        );
    }
} );
