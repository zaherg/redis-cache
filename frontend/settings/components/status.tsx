import { useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { caution, check, error, Icon, info } from '@wordpress/icons';
import { AlertDialog, Button, ButtonLink, Card } from '@wordpress/ui';
import type { MouseEvent } from 'react';

import { CheckCircle, PowerOff } from '@redis-cache/settings/icons';
import type { RedisCache } from '@redis-cache/types/rediscache';

const { Root, Content } = Card;

type HeroStateKey =
    'disabled' | 'foreign-dropin' | 'outdated' | 'not-enabled' | 'unreachable' | 'connected' | 'unknown';

type PillTone = 'success' | 'warning' | 'error' | 'neutral';

interface HeroState {
    key: HeroStateKey;
    headline: string;
    icon: typeof CheckCircle;
    iconClassName: string;
    description: string | null;
}

const resolveHeroState = ( settings: RedisCache ): HeroState => {
    const { connection } = settings;

    if ( settings.isRedisDisabled ) {
        return {
            key: 'disabled',
            headline: __( 'Disabled', 'redis-cache' ),
            icon: PowerOff,
            iconClassName: 'status-card__icon--neutral',
            description: __( 'WP_REDIS_DISABLED is active in your WordPress configuration.', 'redis-cache' ),
        };
    }

    if ( settings.isDropinPresent && ! settings.isCacheDropinValid ) {
        return {
            key: 'foreign-dropin',
            headline: __( 'Foreign drop-in detected', 'redis-cache' ),
            icon: caution,
            iconClassName: 'status-card__icon--warning',
            description: __(
                'Another object-cache.php drop-in is currently installed. Review it before replacing it with Redis Object Cache.',
                'redis-cache',
            ),
        };
    }

    if ( settings.isDropinOutdated ) {
        return {
            key: 'outdated',
            headline: __( 'Drop-in update available', 'redis-cache' ),
            icon: caution,
            iconClassName: 'status-card__icon--warning',
            description: __(
                'The installed object-cache.php drop-in is older than the plugin version.',
                'redis-cache',
            ),
        };
    }

    if ( ! settings.isDropinPresent ) {
        return {
            key: 'not-enabled',
            headline: __( 'Not enabled', 'redis-cache' ),
            icon: PowerOff,
            iconClassName: 'status-card__icon--neutral',
            description: __(
                'Enable the Redis object cache drop-in to store WordPress object cache entries in Redis.',
                'redis-cache',
            ),
        };
    }

    if ( connection.connection !== true || connection.status === false ) {
        return {
            key: 'unreachable',
            headline: __( 'Redis unreachable', 'redis-cache' ),
            icon: error,
            iconClassName: 'status-card__icon--error',
            description:
                connection.connectionError || __( 'WordPress could not reach the Redis server.', 'redis-cache' ),
        };
    }

    if ( connection.status === true ) {
        return {
            key: 'connected',
            headline: __( 'Connected', 'redis-cache' ),
            icon: CheckCircle,
            iconClassName: 'green',
            description: null,
        };
    }

    return {
        key: 'unknown',
        headline: __( 'Status unknown', 'redis-cache' ),
        icon: info,
        iconClassName: 'status-card__icon--neutral',
        description: connection.getStatus,
    };
};

interface StatusPillProps {
    tone: PillTone;
    icon: typeof check;
    label: string;
}

const StatusPill = ( { tone, icon, label }: StatusPillProps ) => {
    const toneClass = tone === 'neutral' ? '' : ` redis-status-pill--${ tone }`;

    return (
        <span className={ `redis-status-pill${ toneClass }` }>
            <Icon icon={ icon } size={ 16 } />
            <span>{ label }</span>
        </span>
    );
};

interface ActionLinkProps {
    href: string;
    label: string;
    variant: 'solid' | 'outline';
    tone: 'brand' | 'neutral';
    disabled?: boolean;
    isDestructive?: boolean;
}

const getActionClassName = ( isDestructive: boolean ): string =>
    isDestructive ? 'status-card__action-button status-card__action-button--destructive' : 'status-card__action-button';

const ActionLink = ( { href, label, variant, tone, disabled = false, isDestructive = false }: ActionLinkProps ) =>
    disabled ? (
        <Button className={ getActionClassName( isDestructive ) } variant={ variant } tone={ tone } disabled>
            { label }
        </Button>
    ) : (
        <ButtonLink className={ getActionClassName( isDestructive ) } href={ href } variant={ variant } tone={ tone }>
            { label }
        </ButtonLink>
    );

interface ConfirmedActionLinkProps extends ActionLinkProps {
    dialogTitle: string;
    dialogDescription: string;
    confirmText: string;
    intent: 'default' | 'irreversible';
}

const ConfirmedActionLink = ( {
    href,
    label,
    variant,
    tone,
    disabled = false,
    isDestructive = false,
    dialogTitle,
    dialogDescription,
    confirmText,
    intent,
}: ConfirmedActionLinkProps ) => {
    const [ open, setOpen ] = useState( false );
    const triggerRef = useRef< HTMLAnchorElement >( null );
    const navigatingRef = useRef( false );

    if ( disabled ) {
        return (
            <Button className={ getActionClassName( isDestructive ) } variant={ variant } tone={ tone } disabled>
                { label }
            </Button>
        );
    }

    const handleClick = ( event: MouseEvent< HTMLAnchorElement > ) => {
        if ( event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) {
            return;
        }

        event.preventDefault();
        setOpen( true );
    };

    const handleConfirm = () => {
        if ( navigatingRef.current ) {
            return { close: false };
        }

        navigatingRef.current = true;
        window.location.assign( href );
        return { close: false };
    };

    return (
        <>
            <ButtonLink
                ref={ triggerRef }
                className={ getActionClassName( isDestructive ) }
                href={ href }
                variant={ variant }
                tone={ tone }
                onClick={ handleClick }
            >
                { label }
            </ButtonLink>
            <AlertDialog.Root open={ open } onOpenChange={ setOpen } onConfirm={ handleConfirm }>
                <AlertDialog.Popup
                    intent={ intent }
                    title={ dialogTitle }
                    description={ dialogDescription }
                    confirmButtonText={ confirmText }
                    cancelButtonText={ __( 'Cancel', 'redis-cache' ) }
                    finalFocus={ triggerRef }
                />
            </AlertDialog.Root>
        </>
    );
};

export const Status = ( { settings }: { settings: RedisCache } ) => {
    const { connection } = settings;
    const heroState = resolveHeroState( settings );

    const dropinPill: StatusPillProps = ! settings.isDropinPresent
        ? { tone: 'neutral', icon: info, label: __( 'Drop-in: Not installed', 'redis-cache' ) }
        : settings.isDropinOutdated
          ? { tone: 'warning', icon: caution, label: __( 'Drop-in: Outdated', 'redis-cache' ) }
          : settings.isCacheDropinValid
            ? { tone: 'success', icon: check, label: __( 'Drop-in: Valid', 'redis-cache' ) }
            : { tone: 'error', icon: error, label: __( 'Drop-in: Foreign', 'redis-cache' ) };

    const filesystemPill: StatusPillProps =
        connection.filesystemWritable === true
            ? { tone: 'success', icon: check, label: __( 'Filesystem: Writable', 'redis-cache' ) }
            : ! connection.filesystemAllowed
              ? { tone: 'error', icon: error, label: __( 'Filesystem: Disabled', 'redis-cache' ) }
              : { tone: 'error', icon: error, label: __( 'Filesystem: Not writable', 'redis-cache' ) };

    const needsFilesystemWrite =
        heroState.key === 'not-enabled' || heroState.key === 'outdated' || heroState.key === 'foreign-dropin';

    return (
        <Root className="status-card">
            <Content className="status-card__content">
                <div className="status-card__summary">
                    <div className="status-card__icon shrink-0">
                        <Icon icon={ heroState.icon } size={ 40 } className={ heroState.iconClassName } />
                    </div>
                    <div className="status-card__status">
                        <h2 className="status-card__headline">{ heroState.headline }</h2>
                        <div className="status-card__pills">
                            <StatusPill { ...dropinPill } />
                            <StatusPill { ...filesystemPill } />
                        </div>
                        { heroState.description && (
                            <p className="status-card__description">{ heroState.description }</p>
                        ) }
                        { needsFilesystemWrite && connection.filesystemWritable !== true && (
                            <p className="status-card__note">
                                { ! connection.filesystemAllowed
                                    ? __( 'File modifications are disabled in WordPress.', 'redis-cache' )
                                    : __( 'WordPress cannot write to wp-content right now.', 'redis-cache' ) }
                            </p>
                        ) }
                    </div>
                </div>
                <ActionButtons settings={ settings } heroKey={ heroState.key } />
            </Content>
        </Root>
    );
};

const ActionButtons = ( { settings, heroKey }: { settings: RedisCache; heroKey: HeroStateKey } ) => {
    const { actions, connection, isMultisite } = settings;

    if ( ! actions ) {
        return null;
    }

    const canWrite = connection.filesystemWritable === true;
    const canConnect = connection.connection === true;

    const disableDialogTitle = isMultisite
        ? __( 'Disable Network Object Cache?', 'redis-cache' )
        : __( 'Disable Object Cache?', 'redis-cache' );
    const disableDialogDescription = isMultisite
        ? __(
              'This removes the object-cache.php drop-in and flushes Redis for all sites on the network. WordPress will fall back to database queries until you re-enable it.',
              'redis-cache',
          )
        : __(
              'This removes the object-cache.php drop-in and flushes Redis. WordPress will fall back to database queries until you re-enable it.',
              'redis-cache',
          );

    const disableButton = connection.filesystemAllowed &&
        settings.isCacheDropinValid &&
        ! settings.isDropinOutdated && (
            <ConfirmedActionLink
                href={ actions[ 'disable-cache' ] }
                label={ __( 'Disable Object Cache', 'redis-cache' ) }
                variant="outline"
                tone="neutral"
                isDestructive
                dialogTitle={ disableDialogTitle }
                dialogDescription={ disableDialogDescription }
                confirmText={ __( 'Disable Object Cache', 'redis-cache' ) }
                intent="irreversible"
            />
        );

    if ( heroKey === 'disabled' ) {
        return null;
    }

    if ( heroKey === 'foreign-dropin' ) {
        if ( ! connection.filesystemAllowed ) {
            return null;
        }

        return (
            <div className="status-card__action-buttons">
                <ConfirmedActionLink
                    href={ actions[ 'enable-cache' ] }
                    label={ __( 'Replace Drop-in', 'redis-cache' ) }
                    variant="outline"
                    tone="neutral"
                    isDestructive
                    disabled={ ! canWrite || ! canConnect }
                    dialogTitle={ __( 'Replace Foreign Drop-in?', 'redis-cache' ) }
                    dialogDescription={
                        isMultisite
                            ? __(
                                  'This will overwrite the existing object-cache.php drop-in across the network and replace it with Redis Object Cache.',
                                  'redis-cache',
                              )
                            : __(
                                  'This will overwrite the existing object-cache.php drop-in and replace it with Redis Object Cache.',
                                  'redis-cache',
                              )
                    }
                    confirmText={ __( 'Replace Drop-in', 'redis-cache' ) }
                    intent="irreversible"
                />
            </div>
        );
    }

    if ( heroKey === 'outdated' ) {
        if ( ! connection.filesystemAllowed ) {
            return null;
        }

        return (
            <div className="status-card__action-buttons">
                <ActionLink
                    href={ actions[ 'update-dropin' ] }
                    label={ __( 'Update Drop-in', 'redis-cache' ) }
                    variant="solid"
                    tone="brand"
                    disabled={ ! canWrite }
                />
            </div>
        );
    }

    if ( heroKey === 'not-enabled' ) {
        return (
            <div className="status-card__action-buttons">
                <ActionLink
                    href={ actions[ 'enable-cache' ] }
                    label={ __( 'Enable Object Cache', 'redis-cache' ) }
                    variant="solid"
                    tone="brand"
                    disabled={ ! canWrite || ! canConnect }
                />
            </div>
        );
    }

    if ( heroKey === 'connected' ) {
        return (
            <div className="status-card__action-buttons">
                <ActionLink
                    href={ actions[ 'flush-cache' ] }
                    label={
                        isMultisite ? __( 'Flush Network Cache', 'redis-cache' ) : __( 'Flush Cache', 'redis-cache' )
                    }
                    variant="outline"
                    tone="brand"
                />
                { disableButton }
            </div>
        );
    }

    if ( disableButton ) {
        return <div className="status-card__action-buttons">{ disableButton }</div>;
    }

    return null;
};
