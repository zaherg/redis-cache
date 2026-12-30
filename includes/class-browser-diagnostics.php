<?php
/**
 * Browser-safe diagnostics projection
 *
 * @package Rhubarb\RedisCache
 */

namespace Rhubarb\RedisCache;

defined( 'ABSPATH' ) || exit;

/**
 * Projects internal diagnostics onto the browser's display-only contract.
 */
class Browser_Diagnostics {

    /**
     * Project internal diagnostics onto the browser's display-only contract.
     *
     * Raw diagnostics remain available server-side. Unknown fields and malformed
     * display values are deliberately omitted, never copied as a fallback.
     *
     * @param mixed $diagnostics Raw diagnostics array from the object cache drop-in.
     * @return array|null
     */
    public static function from_array( $diagnostics ) {
        if ( ! is_array( $diagnostics ) ) {
            return null;
        }

        $data = [ 'hasPassword' => false ];
        $credentials = [ $diagnostics ];

        if ( isset( $diagnostics['parameters'] ) && is_array( $diagnostics['parameters'] ) ) {
            $credentials[] = $diagnostics['parameters'];
        }

        foreach ( $credentials as $parameters ) {
            $password = $parameters['password'] ?? null;
            $data['hasPassword'] = $data['hasPassword'] || self::password_is_set( $password );
            $username = $parameters['username'] ?? ( is_array( $password ) ? ( $password[0] ?? null ) : null );

            if ( ! isset( $data['username'] ) && is_string( $username ) && $username !== '' ) {
                $data['username'] = $username;
            }
        }

        foreach ( [ 'host', 'path' ] as $field ) {
            $endpoint = self::connection_endpoint( $diagnostics[ $field ] ?? null );

            if ( $endpoint !== null ) {
                $data[ $field ] = $endpoint['identity'];
                $data['hasPassword'] = $data['hasPassword'] || $endpoint['hasPassword'];
            }
        }

        foreach ( [ 'cluster', 'shards', 'servers' ] as $field ) {
            if ( ! isset( $diagnostics[ $field ] ) || ! is_array( $diagnostics[ $field ] ) ) {
                continue;
            }

            $data[ $field ] = [];

            foreach ( $diagnostics[ $field ] as $server ) {
                $endpoint = self::connection_endpoint( $server );

                if ( $endpoint !== null ) {
                    $data[ $field ][] = $endpoint['identity'];
                    $data['hasPassword'] = $data['hasPassword'] || $endpoint['hasPassword'];
                }
            }
        }

        foreach ( [ 'port', 'database', 'timeout', 'read_timeout', 'retry_interval' ] as $field ) {
            $value = $diagnostics[ $field ] ?? null;

            if (
                ! ( is_int( $value ) || is_float( $value ) || is_string( $value ) )
                || ! is_numeric( $value )
                || ! is_finite( (float) $value )
            ) {
                continue;
            }

            $number = (float) $value;
            $minimum = in_array( $field, [ 'port', 'timeout', 'read_timeout' ], true ) ? -1 : 0;

            if (
                $number < $minimum
                || ( in_array( $field, [ 'port', 'database', 'retry_interval' ], true ) && floor( $number ) !== $number )
                || ( $field === 'port' && $number > 65535 )
            ) {
                continue;
            }

            $data[ $field ] = $value;
        }

        return $data;
    }

    /**
     * Check password presence without publishing its value or length.
     *
     * @param mixed $password A scalar password or supported ACL tuple.
     * @return bool
     */
    protected static function password_is_set( $password ) {
        if ( is_array( $password ) ) {
            $password = $password[1] ?? null;
        }

        return is_scalar( $password ) && (string) $password !== '';
    }

    /**
     * Reconstruct an endpoint identity without userinfo, query or fragment data.
     *
     * @param mixed $endpoint A host, host/port, connection URI or Unix socket path.
     * @return array|null Safe identity and password-presence metadata, or null.
     */
    protected static function connection_endpoint( $endpoint ) {
        if ( ! is_string( $endpoint ) || $endpoint === '' || preg_match( '/[\x00-\x20\x7f]/', $endpoint ) ) {
            return null;
        }

        $unix = stripos( $endpoint, 'unix:' ) === 0;

        if ( $unix || $endpoint[0] === '/' ) {
            $path = $unix ? preg_replace( '#\Aunix:(?://)?#i', '', $endpoint ) : $endpoint;
            $identity = substr( $path, 0, strcspn( $path, '?#' ) );

            if ( ! preg_match( '#\A/(?!/)[a-zA-Z0-9_./-]+\z#', $identity ) ) {
                return null;
            }

            // phpcs:ignore WordPress.WP.AlternativeFunctions.parse_url_parse_url -- The validated path alone is used for display.
            $parts = parse_url( $path );

            if ( $parts === false ) {
                return null;
            }

            $identity = $unix ? 'unix://' . $identity : $identity;
        } else {
            $has_scheme = strpos( $endpoint, '://' ) !== false;

            if ( ! $has_scheme && filter_var( $endpoint, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6 ) !== false ) {
                $endpoint = '[' . $endpoint . ']';
            }

            // phpcs:ignore WordPress.WP.AlternativeFunctions.parse_url_parse_url -- Only validated identity components are returned.
            $parts = parse_url( $has_scheme ? $endpoint : 'tcp://' . $endpoint );

            if (
                $parts === false
                || ! isset( $parts['host'], $parts['scheme'] )
                || ! in_array( strtolower( $parts['scheme'] ), [ 'tcp', 'tls', 'redis', 'rediss' ], true )
            ) {
                return null;
            }

            // Redis URIs may select a database in the path; it is not part of the endpoint identity.
            if (
                isset( $parts['path'] )
                && $parts['path'] !== ''
                && (
                    ! in_array( strtolower( $parts['scheme'] ), [ 'redis', 'rediss' ], true )
                    || ! preg_match( '#\A/[0-9]+\z#', $parts['path'] )
                )
            ) {
                return null;
            }

            $host = $parts['host'];
            $ipv6 = $host[0] === '[' && substr( $host, -1 ) === ']';
            $valid_host = $ipv6
                ? filter_var( substr( $host, 1, -1 ), FILTER_VALIDATE_IP, FILTER_FLAG_IPV6 )
                : filter_var( $host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME );

            if ( $valid_host === false ) {
                return null;
            }

            $identity = ( $has_scheme ? strtolower( $parts['scheme'] ) . '://' : '' ) . $host;

            if ( isset( $parts['port'] ) ) {
                $identity .= ':' . $parts['port'];
            }
        }

        $parameters = [];
        parse_str( $parts['query'] ?? '', $parameters );

        return [
            'identity' => $identity,
            'hasPassword' => self::password_is_set( $parts['pass'] ?? null )
                || self::password_is_set( $parameters['password'] ?? null ),
        ];
    }
}
