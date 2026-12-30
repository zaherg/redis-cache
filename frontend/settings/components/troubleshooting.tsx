import { Button } from '@wordpress/components';
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Card } from '@wordpress/ui';

import { useSettings } from '@redis-cache/settings/hooks/use-settings';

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

export const Troubleshooting = () => {
    const { settings } = useSettings();
    const report = settings.diagnosticsReport ?? '';
    const [ copyStatus, setCopyStatus ] = useState< 'success' | 'error' | undefined >();
    const copyButtonRef = useRef< HTMLButtonElement >( null );

    useEffect( () => {
        if ( ! copyStatus ) return;

        const id = setTimeout( () => setCopyStatus( undefined ), 5000 );
        return () => clearTimeout( id );
    }, [ copyStatus ] );

    useEffect( () => {
        if ( ! report || ! copyButtonRef.current || ! window.ClipboardJS ) return;

        const clipboard = new window.ClipboardJS( copyButtonRef.current, {
            text: () => report,
        } );
        clipboard.on( 'success', ( event ) => {
            event.clearSelection();
            setCopyStatus( 'success' );
        } );
        clipboard.on( 'error', () => setCopyStatus( 'error' ) );

        return () => clipboard.destroy();
    }, [ report ] );

    return (
        <Card.Root className="troubleshooting-card">
            <Card.Header className="troubleshooting-card__header">
                <Card.Title>
                    <h2>{ __( 'Troubleshooting', 'redis-cache' ) }</h2>
                </Card.Title>
                <div className="flex items-center" style={ { gap: '0.75rem' } }>
                    { copyStatus === 'success' && <div className="success">{ __( 'Copied!', 'redis-cache' ) }</div> }
                    <Button
                        ref={ copyButtonRef }
                        variant="secondary"
                        size="compact"
                        disabled={ ! report || ! window.ClipboardJS }
                    >
                        { __( 'Copy to clipboard', 'redis-cache' ) }
                    </Button>
                </div>
            </Card.Header>
            <Card.Content className="troubleshooting-card__content">
                <textarea
                    className="troubleshooting-card__report"
                    aria-label={ __( 'Diagnostics', 'redis-cache' ) }
                    readOnly
                    rows={ 18 }
                    value={ report }
                />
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
