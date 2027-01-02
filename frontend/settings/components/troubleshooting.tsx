import { speak } from '@wordpress/a11y';
import { Button } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Card } from '@wordpress/ui';

import type { RedisCache } from '@redis-cache/types/rediscache';

declare global {
    interface Window {
        // biome-ignore lint/style/useNamingConvention: ClipboardJS is provided by WordPress.
        ClipboardJS?: new (
            trigger: Element,
            options: { text: () => string },
        ) => {
            on: ( event: 'success' | 'error', callback: ( event: { clearSelection: () => void } ) => void ) => void;
            destroy: () => void;
        };
    }
}

export const Troubleshooting = ( { settings }: { settings: RedisCache } ) => {
    const report = settings.diagnosticsReport ?? '';

    const [ copyStatus, setCopyStatus ] = useState< 'success' | 'error' | undefined >();
    const copyButtonRef = useRef< HTMLButtonElement >( null );
    const textareaRef = useRef< HTMLTextAreaElement >( null );

    const errorSummary = sprintf(
        // translators: %d = Number of recorded cache errors.
        _n( '%d error', '%d errors', settings.cacheErrorsCount, 'redis-cache' ),
        settings.cacheErrorsCount,
    );

    const summary = sprintf(
        // translators: 1: PHP version, 2: Plugin version, 3: Localized error count string.
        __( 'PHP %1$s · Plugin %2$s · %3$s', 'redis-cache' ),
        settings.phpVersion,
        settings.pluginVersion,
        errorSummary,
    );

    useEffect( () => {
        if ( ! copyStatus ) {
            return;
        }

        const id = window.setTimeout( () => setCopyStatus( undefined ), 5000 );
        return () => window.clearTimeout( id );
    }, [ copyStatus ] );

    useEffect( () => {
        if ( copyStatus !== 'error' ) {
            return;
        }

        const frame = window.requestAnimationFrame( () => {
            textareaRef.current?.focus();
            textareaRef.current?.select();
        } );

        return () => window.cancelAnimationFrame( frame );
    }, [ copyStatus ] );

    useEffect( () => {
        if ( ! report || ! copyButtonRef.current || ! window.ClipboardJS ) {
            return;
        }

        const clipboard = new window.ClipboardJS( copyButtonRef.current, {
            text: () => report,
        } );

        clipboard.on( 'success', ( event ) => {
            event.clearSelection();
            setCopyStatus( 'success' );
            speak( __( 'Diagnostics copied to clipboard.', 'redis-cache' ), 'polite' );
        } );

        clipboard.on( 'error', () => {
            setCopyStatus( 'error' );
            speak(
                __( 'Could not copy diagnostics. Select and copy the report manually.', 'redis-cache' ),
                'assertive',
            );
        } );

        return () => clipboard.destroy();
    }, [ report ] );

    return (
        <Card.Root className="troubleshooting-card">
            <Card.Header className="troubleshooting-card__header">
                <Card.Title>
                    <h2>{ __( 'Troubleshooting', 'redis-cache' ) }</h2>
                </Card.Title>
                <div className="troubleshooting-card__actions">
                    { copyStatus === 'success' && <span className="success">{ __( 'Copied!', 'redis-cache' ) }</span> }
                    <Button
                        ref={ copyButtonRef }
                        variant="secondary"
                        size="compact"
                        disabled={ ! report || ! window.ClipboardJS }
                    >
                        { __( 'Copy diagnostics', 'redis-cache' ) }
                    </Button>
                </div>
            </Card.Header>
            <Card.Content className="troubleshooting-card__content">
                <textarea
                    ref={ textareaRef }
                    className="troubleshooting-card__report"
                    aria-label={ __( 'Diagnostics', 'redis-cache' ) }
                    readOnly
                    rows={ 10 }
                    value={ report }
                />
                <p className="troubleshooting-card__summary">
                    <bdi dir="ltr">{ summary }</bdi>
                </p>
                <p className="troubleshooting-card__feedback" role="status">
                    { copyStatus === 'error' && (
                        <span className="error">
                            { __( 'Could not copy diagnostics. Select and copy the report manually.', 'redis-cache' ) }
                        </span>
                    ) }
                </p>
            </Card.Content>
        </Card.Root>
    );
};
