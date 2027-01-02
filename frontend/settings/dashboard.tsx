import { createInterpolateElement } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

import { Connections } from '@redis-cache/settings/components/connections';
import { Metrics } from '@redis-cache/settings/components/metrics';
import { Notification } from '@redis-cache/settings/components/notification';
import { ObjectCachePro } from '@redis-cache/settings/components/object-cache-pro';
import { Status } from '@redis-cache/settings/components/status';
import { Troubleshooting } from '@redis-cache/settings/components/troubleshooting';
import type { RedisCache } from '@redis-cache/types/rediscache';

export const Dashboard = ( { settings }: { settings: RedisCache } ) => {
    const { isRedisDisabled, isMetricsEnabled } = settings;
    const { connectionError, filesystemError } = settings.connection;

    return (
        <div className="columns">
            <div className="content-column flex flex-1 flex-col gap-y-4">
                { isRedisDisabled && (
                    <Notification
                        type="error"
                        autoDismiss={ 0 }
                        message={ createInterpolateElement(
                            sprintf(
                                // translators: %s = the WP_REDIS_DISABLED config constant, wrapped in a <code> tag.
                                __( 'The object cache is disabled because the %s constant is set.', 'redis-cache' ),
                                '<code>WP_REDIS_DISABLED</code>',
                            ),
                            { code: <code /> },
                        ) }
                    />
                ) }
                { ! isRedisDisabled && connectionError && (
                    <Notification
                        type="error"
                        autoDismiss={ 0 }
                        message={
                            <>
                                <strong>{ __( 'Redis is unreachable:', 'redis-cache' ) }</strong> { connectionError }
                            </>
                        }
                    />
                ) }
                { ! isRedisDisabled && filesystemError && (
                    <Notification type="error" autoDismiss={ 0 } message={ filesystemError } />
                ) }
                <section className="status">
                    <Status settings={ settings } />
                </section>
                { isMetricsEnabled && (
                    <section id="metrics" className="metrics">
                        <Metrics settings={ settings } />
                    </section>
                ) }
                <section className="connections">
                    <Connections settings={ settings } />
                </section>
                <section className="troubleshooting">
                    <Troubleshooting settings={ settings } />
                </section>
            </div>
            <div className="sidebar-column shrink-0">
                <ObjectCachePro settings={ settings } />
            </div>
        </div>
    );
};
