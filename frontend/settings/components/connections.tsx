import { __, sprintf } from '@wordpress/i18n';
import { check, error, Icon } from '@wordpress/icons';
import { Card } from '@wordpress/ui';
import type { ReactNode } from 'react';

import type { RedisCache } from '@redis-cache/types/rediscache';

interface ConnectionItemProps {
    label: string;
    children: ReactNode;
    fullWidth?: boolean;
}

const ConnectionItem = ( { label, children, fullWidth = false }: ConnectionItemProps ) => (
    <div className={ fullWidth ? 'connections-card__item connections-card__item--full' : 'connections-card__item' }>
        <dt>{ label }</dt>
        <dd>{ children }</dd>
    </div>
);

const EndpointList = ( { nodes }: { nodes: string[] } ) => (
    <ul className="connections-card__list mt-0 mb-0 pl-0">
        { nodes.map( ( node ) => (
            <li className="mt-0 mb-0" key={ node }>
                <bdi dir="ltr">{ node }</bdi>
            </li>
        ) ) }
    </ul>
);

export const Connections = ( { settings }: { settings: RedisCache } ) => {
    const { connection } = settings;
    const diagnostics = connection.diagnostics;

    if ( ! connection.status || ! diagnostics ) {
        return null;
    }

    const isReachable = connection.connection === true;

    return (
        <Card.Root className="connections-card">
            <Card.Header className="connections-card__header">
                <Card.Title>
                    <h2>{ __( 'Connection', 'redis-cache' ) }</h2>
                </Card.Title>
            </Card.Header>
            <Card.Content className="connections-card__content">
                <dl className="connections-card__grid font-md" aria-label={ __( 'Connection', 'redis-cache' ) }>
                    { connection.clientName && (
                        <ConnectionItem label={ __( 'Client', 'redis-cache' ) }>
                            <bdi dir="ltr">{ connection.clientName }</bdi>
                        </ConnectionItem>
                    ) }
                    <ConnectionItem label={ __( 'Redis', 'redis-cache' ) }>
                        <span className="connections-card__reachability">
                            <span
                                className={
                                    isReachable
                                        ? 'redis-status-pill redis-status-pill--success'
                                        : 'redis-status-pill redis-status-pill--error'
                                }
                            >
                                <Icon icon={ isReachable ? check : error } size={ 16 } />
                                <span>
                                    { isReachable
                                        ? __( 'Reachable', 'redis-cache' )
                                        : __( 'Unreachable', 'redis-cache' ) }
                                </span>
                            </span>
                            <span className="connections-card__caption">{ __( 'at page load', 'redis-cache' ) }</span>
                        </span>
                    </ConnectionItem>
                    { connection.prefix && (
                        <ConnectionItem label={ __( 'Key Prefix', 'redis-cache' ) }>
                            <bdi dir="ltr">{ connection.prefix }</bdi>
                        </ConnectionItem>
                    ) }
                    { connection.maxTtl !== null && connection.maxTtl !== '' && (
                        <ConnectionItem label={ __( 'Maximum time to live', 'redis-cache' ) }>
                            <bdi dir="ltr">{ connection.maxTtl }</bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.host && (
                        <ConnectionItem label={ __( 'Host', 'redis-cache' ) }>
                            <bdi dir="ltr">{ diagnostics.host }</bdi>
                        </ConnectionItem>
                    ) }
                    { ! diagnostics.host && diagnostics.path && (
                        <ConnectionItem label={ __( 'Path', 'redis-cache' ) } fullWidth>
                            <bdi dir="ltr">{ diagnostics.path }</bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.port !== undefined && diagnostics.port !== '' && (
                        <ConnectionItem label={ __( 'Port', 'redis-cache' ) }>
                            <bdi dir="ltr">{ diagnostics.port }</bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.database !== undefined && diagnostics.database !== '' && (
                        <ConnectionItem label={ __( 'Database', 'redis-cache' ) }>
                            <bdi dir="ltr">{ diagnostics.database }</bdi>
                        </ConnectionItem>
                    ) }
                    { connection.version && (
                        <ConnectionItem label={ __( 'Redis Version', 'redis-cache' ) }>
                            <bdi dir="ltr">{ connection.version }</bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.username && (
                        <ConnectionItem label={ __( 'Username', 'redis-cache' ) }>
                            <bdi dir="ltr">{ diagnostics.username }</bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.hasPassword && (
                        <ConnectionItem label={ __( 'Password', 'redis-cache' ) }>
                            <code>••••••••</code>
                        </ConnectionItem>
                    ) }
                    { diagnostics.timeout !== undefined && diagnostics.timeout !== '' && (
                        <ConnectionItem label={ __( 'Connection Timeout', 'redis-cache' ) }>
                            <bdi dir="ltr">
                                { sprintf(
                                    // translators: %s = Redis connection/read timeout in seconds.
                                    __( '%ss', 'redis-cache' ),
                                    String( diagnostics.timeout ),
                                ) }
                            </bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.read_timeout !== undefined && diagnostics.read_timeout !== '' && (
                        <ConnectionItem label={ __( 'Read Timeout', 'redis-cache' ) }>
                            <bdi dir="ltr">
                                { sprintf(
                                    // translators: %s = Redis connection/read timeout in seconds.
                                    __( '%ss', 'redis-cache' ),
                                    String( diagnostics.read_timeout ),
                                ) }
                            </bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.retry_interval !== undefined && diagnostics.retry_interval !== '' && (
                        <ConnectionItem label={ __( 'Retry Interval', 'redis-cache' ) }>
                            <bdi dir="ltr">
                                { sprintf(
                                    // translators: %s = Redis retry interval in milliseconds.
                                    __( '%sms', 'redis-cache' ),
                                    String( diagnostics.retry_interval ),
                                ) }
                            </bdi>
                        </ConnectionItem>
                    ) }
                    { diagnostics.cluster && diagnostics.cluster.length > 0 && (
                        <ConnectionItem label={ __( 'Cluster', 'redis-cache' ) } fullWidth>
                            <EndpointList nodes={ diagnostics.cluster } />
                        </ConnectionItem>
                    ) }
                    { diagnostics.shards && diagnostics.shards.length > 0 && (
                        <ConnectionItem label={ __( 'Shards', 'redis-cache' ) } fullWidth>
                            <EndpointList nodes={ diagnostics.shards } />
                        </ConnectionItem>
                    ) }
                    { diagnostics.servers && diagnostics.servers.length > 0 && (
                        <ConnectionItem label={ __( 'Servers', 'redis-cache' ) } fullWidth>
                            <EndpointList nodes={ diagnostics.servers } />
                        </ConnectionItem>
                    ) }
                </dl>
            </Card.Content>
        </Card.Root>
    );
};
