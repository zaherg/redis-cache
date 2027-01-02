import { createInterpolateElement } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { check, closeSmall, Icon } from '@wordpress/icons';
import { ButtonLink, Card } from '@wordpress/ui';

import type { RedisCache } from '@redis-cache/types/rediscache';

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

export const ObjectCachePro = ( { settings }: { settings: RedisCache } ) => {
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

    if ( disableProBanner ) {
        return null;
    }

    const meetsRequirements = isPhp7 && ( isPhpredis311 || isRelayInstalled );

    return (
        <div className="section-pro">
            <Card.Root>
                <Card.Header>
                    <Card.Title>
                        <h2 className="title">
                            <span className="pro-brand">Object Cache Pro</span>
                            <span className="sub-title">
                                { __( 'More performance. More reliability.', 'redis-cache' ) }
                            </span>
                        </h2>
                    </Card.Title>
                </Card.Header>
                <Card.Content>
                    <p className="section-pro__intro">
                        { createInterpolateElement(
                            __(
                                '<strong>A business class object cache backend.</strong> Truly reliable, highly-optimized and fully customizable, with a <u>dedicated engineer</u> when you most need it.',
                                'redis-cache',
                            ),
                            { strong: <strong />, u: <u /> },
                        ) }
                    </p>
                    <ul className="section-pro__features">
                        { features.map( ( feature ) => (
                            <li key={ feature } className="section-pro__feature">
                                <Icon icon={ check } className="green shrink-0" size={ 20 } />
                                <span>{ feature }</span>
                            </li>
                        ) ) }
                    </ul>
                    <ButtonLink
                        className="section-pro__cta"
                        variant="outline"
                        tone="brand"
                        href={ objectCacheProLink }
                        openInNewTab
                    >
                        { __( 'Learn more', 'redis-cache' ) }
                    </ButtonLink>
                    <Card.FullBleed className="section-pro__footer">
                        <p
                            className={
                                meetsRequirements
                                    ? 'section-pro__compat section-pro__compat--met'
                                    : 'section-pro__compat section-pro__compat--unmet'
                            }
                        >
                            <Icon
                                icon={ meetsRequirements ? check : closeSmall }
                                className={ meetsRequirements ? 'green shrink-0' : 'red shrink-0' }
                                size={ 18 }
                            />
                            <span>
                                { meetsRequirements
                                    ? __(
                                          'Your site meets the system requirements for the Pro version.',
                                          'redis-cache',
                                      )
                                    : createInterpolateElement(
                                          __(
                                              'Your site <i>does not</i> meet the requirements for the Pro version:',
                                              'redis-cache',
                                          ),
                                          { i: <i /> },
                                      ) }
                            </span>
                        </p>
                        { ! meetsRequirements && (
                            <ul className="section-pro__reasons">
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
                                { ! isRelayInstalled &&
                                    isPhpredisInstalled &&
                                    ! isPhpredis311 &&
                                    phpredisVersion !== null && (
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
                        ) }
                    </Card.FullBleed>
                </Card.Content>
            </Card.Root>
        </div>
    );
};
