import { createInterpolateElement } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { check, Icon } from '@wordpress/icons';
import { Card } from '@wordpress/ui';

import { useSettings } from '@redis-cache/settings/hooks/use-settings';

const features = [
    __( 'Rewritten for raw performance', 'redis-cache' ),
    __( '100% WordPress API compliant', 'redis-cache' ),
    __( 'Faster serialization and compression', 'redis-cache' ),
    __( 'Easy debugging & logging', 'redis-cache' ),
    __( 'Cache prefetching and analytics', 'redis-cache' ),
    __( 'Fully unit tested (100% code coverage)', 'redis-cache' ),
    __( 'Secure connections with TLS', 'redis-cache' ),
    __( 'Health checks via WordPress & WP CLI', 'redis-cache' ),
    __( 'Optimized for WooCommerce, Jetpack & Yoast SEO', 'redis-cache' ),
];

export const ObjectCachePro = () => {
    const { settings } = useSettings();
    const {
        phpVersion,
        phpredisVersion,
        isPhp7,
        disableProBanner,
        isPhpredisInstalled,
        isRelayInstalled,
        isPhpredis311,
        links: { objectCachePro: objectCacheProLink },
    } = settings;

    if ( disableProBanner ) return null;
    return (
        <div className="section-pro">
            <Card.Root>
                <Card.Header className="header">
                    <Card.Title>
                        <h2 className="title">
                            { createInterpolateElement(
                                sprintf(
                                    // translators: %s = Object Cache Pro wrapped in formatting tags.
                                    __( '%s', 'redis-cache' ),
                                    '<brand>Object Cache Pro</brand>',
                                ),
                                { brand: <span className="pro-brand" /> },
                            ) }
                            <div className="sub-title">
                                { __( 'More performance. More reliability.', 'redis-cache' ) }
                            </div>
                        </h2>
                    </Card.Title>
                </Card.Header>
                <Card.Content>
                    <p>
                        { createInterpolateElement(
                            __(
                                '<strong>A business class object cache backend.</strong> Truly reliable, highly-optimized and fully customizable, with a <u>dedicated engineer</u> when you most need it.',
                                'redis-cache',
                            ),
                            { strong: <strong />, u: <u /> },
                        ) }
                    </p>
                    <ul>
                        { features?.map( ( feature, index ) => (
                            <li key={ index } className="flex items-center">
                                <Icon icon={ check } className="green" size={ 24 } /> { feature }
                            </li>
                        ) ) }
                    </ul>
                    <p>
                        <a className="button button-primary" target="_blank" rel="noopener" href={ objectCacheProLink }>
                            { __( 'Learn more', 'redis-cache' ) }
                        </a>
                    </p>
                </Card.Content>
            </Card.Root>
            <p className="compatibility">
                { isPhp7 && ( isPhpredis311 || isRelayInstalled ) ? (
                    <>
                        <span className="dashicons dashicons-yes"></span>
                        <span>
                            { __( 'Your site meets the system requirements for the Pro version.', 'redis-cache' ) }
                        </span>
                    </>
                ) : (
                    <>
                        <span className="dashicons dashicons-no"></span>
                        <span>
                            { createInterpolateElement(
                                __(
                                    'Your site <i>does not</i> meet the requirements for the Pro version:',
                                    'redis-cache',
                                ),
                                { i: <i /> },
                            ) }
                        </span>
                    </>
                ) }
            </p>
            <ul>
                { ! isPhp7 && (
                    <li>
                        { sprintf(
                            // translators: %s = PHP Version.
                            __(
                                'The current version of PHP (%s) is too old. PHP 7.2 or newer is required.',
                                'redis-cache',
                            ),
                            phpVersion,
                        ) }
                    </li>
                ) }
                { ! isRelayInstalled && ! isPhpredisInstalled && (
                    <li>{ __( 'The PhpRedis extension is not installed.', 'redis-cache' ) }</li>
                ) }

                { ! isRelayInstalled && isPhpredisInstalled && ! isPhpredis311 && phpredisVersion !== null && (
                    <li>
                        { sprintf(
                            // translators: %s = Version of the PhpRedis extension.
                            __(
                                'The current version of the PhpRedis extension (%s) is too old. PhpRedis 3.1.1 or newer is required.',
                                'redis-cache',
                            ),
                            phpredisVersion,
                        ) }
                    </li>
                ) }
            </ul>
        </div>
    );
};
