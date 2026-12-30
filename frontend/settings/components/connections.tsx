import { __, sprintf } from '@wordpress/i18n';
import { Card } from '@wordpress/ui';

import { useSettings } from '@redis-cache/settings/hooks/use-settings';

export const Connections = () => {
    const { settings } = useSettings();
    const { connection } = settings ?? {};

    const diagnostics = connection.diagnostics;
    if ( ! connection.status || ! diagnostics ) return;

    return (
        <Card.Root className="connections-card">
            <Card.Header className="connections-card__header">
                <Card.Title>
                    <h2>{ __( 'Connection', 'redis-cache' ) }</h2>
                </Card.Title>
            </Card.Header>
            <Card.Content className="connections-card__content">
                <table className="connections-card__table font-md" aria-label={ __( 'Connection', 'redis-cache' ) }>
                    <tbody>
                        { connection.clientName && (
                            <tr>
                                <th scope="row">{ __( 'Client', 'redis-cache' ) }</th>
                                <td>{ connection.clientName }</td>
                            </tr>
                        ) }
                        { connection.prefix && (
                            <tr>
                                <th scope="row">{ __( 'Key Prefix', 'redis-cache' ) }</th>
                                <td>{ connection.prefix }</td>
                            </tr>
                        ) }
                        { connection.maxTtl !== null && connection.maxTtl !== '' && (
                            <tr>
                                <th scope="row">{ __( 'Maximum time to live', 'redis-cache' ) }</th>
                                <td>{ connection.maxTtl }</td>
                            </tr>
                        ) }
                        <tr>
                            <th scope="row">{ __( 'Redis', 'redis-cache' ) }</th>
                            <td>
                                { connection.connection === true
                                    ? __( 'Reachable', 'redis-cache' )
                                    : __( 'Unreachable', 'redis-cache' ) }
                            </td>
                        </tr>
                        { ( diagnostics.host || diagnostics.path ) && (
                            <tr>
                                <th scope="row">{ __( 'Host', 'redis-cache' ) }</th>
                                <td>{ diagnostics.host ?? diagnostics.path }</td>
                            </tr>
                        ) }
                        { diagnostics.cluster && diagnostics.cluster.length > 0 && (
                            <tr>
                                <th scope="row">{ __( 'Cluster', 'redis-cache' ) }</th>
                                <td>
                                    <ul className="mt-0 mb-0 pl-0">
                                        { diagnostics.cluster.map( ( node: string, index: number ) => (
                                            <li className="mt-0 mb-0" key={ index }>
                                                { node }
                                            </li>
                                        ) ) }
                                    </ul>
                                </td>
                            </tr>
                        ) }
                        { diagnostics.shards && diagnostics.shards.length > 0 && (
                            <tr>
                                <th scope="row">{ __( 'Shards', 'redis-cache' ) }</th>
                                <td>
                                    <ul className="mt-0 mb-0 pl-0">
                                        { diagnostics.shards.map( ( node: string, index: number ) => (
                                            <li className="mt-0 mb-0" key={ index }>
                                                { node }
                                            </li>
                                        ) ) }
                                    </ul>
                                </td>
                            </tr>
                        ) }
                        { diagnostics.servers && diagnostics.servers.length > 0 && (
                            <tr>
                                <th scope="row">{ __( 'Servers', 'redis-cache' ) }</th>
                                <td>
                                    <ul className="mt-0 mb-0 pl-0">
                                        { diagnostics.servers.map( ( node: string, index: number ) => (
                                            <li className="mt-0 mb-0" key={ index }>
                                                { node }
                                            </li>
                                        ) ) }
                                    </ul>
                                </td>
                            </tr>
                        ) }
                        { diagnostics.port !== undefined && diagnostics.port !== '' && (
                            <tr>
                                <th scope="row">{ __( 'Port', 'redis-cache' ) }</th>
                                <td>{ diagnostics.port }</td>
                            </tr>
                        ) }
                        { diagnostics.username && (
                            <tr>
                                <th scope="row">{ __( 'Username', 'redis-cache' ) }</th>
                                <td>{ diagnostics.username }</td>
                            </tr>
                        ) }

                        { diagnostics.hasPassword && (
                            <tr>
                                <th scope="row">{ __( 'Password', 'redis-cache' ) }</th>
                                <td>
                                    <code>••••••••</code>
                                </td>
                            </tr>
                        ) }

                        { diagnostics.database !== undefined && diagnostics.database !== '' && (
                            <tr>
                                <th scope="row">{ __( 'Database', 'redis-cache' ) }</th>
                                <td>{ diagnostics.database }</td>
                            </tr>
                        ) }

                        { connection.version && (
                            <tr>
                                <th scope="row">{ __( 'Redis Version', 'redis-cache' ) }</th>
                                <td>{ connection.version }</td>
                            </tr>
                        ) }

                        { diagnostics.timeout !== undefined && diagnostics.timeout !== '' && (
                            <tr>
                                <th scope="row">{ __( 'Connection Timeout', 'redis-cache' ) }</th>
                                <td>
                                    { sprintf(
                                        // translators: %s = Redis connection/read timeout in seconds.
                                        __( '%ss', 'redis-cache' ),
                                        String( diagnostics.timeout ),
                                    ) }
                                </td>
                            </tr>
                        ) }

                        { diagnostics.read_timeout !== undefined && diagnostics.read_timeout !== '' && (
                            <tr>
                                <th scope="row">{ __( 'Read Timeout', 'redis-cache' ) }</th>
                                <td>
                                    { sprintf(
                                        // translators: %s = Redis connection/read timeout in seconds.
                                        __( '%ss', 'redis-cache' ),
                                        String( diagnostics.read_timeout ),
                                    ) }
                                </td>
                            </tr>
                        ) }

                        { diagnostics.retry_interval !== undefined && diagnostics.retry_interval !== '' && (
                            <tr>
                                <th scope="row">{ __( 'Retry Interval', 'redis-cache' ) }</th>
                                <td>
                                    { sprintf(
                                        // translators: %s = Redis retry interval in milliseconds.
                                        __( '%sms', 'redis-cache' ),
                                        String( diagnostics.retry_interval ),
                                    ) }
                                </td>
                            </tr>
                        ) }
                    </tbody>
                </table>
            </Card.Content>
        </Card.Root>
    );
};
