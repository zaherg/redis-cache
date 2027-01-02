import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { Icon } from '@wordpress/icons';
import { Card } from '@wordpress/ui';

import { CheckCircle, PowerOff } from '@redis-cache/settings/icons';
import type { RedisCache } from '@redis-cache/types/rediscache';

const { Root, Content } = Card;

interface ActionButtonProps {
    href: string;
    label: string;
    isDestructive?: boolean;
    disabled?: boolean;
}

const ActionButton = ( { href, label, isDestructive = false, disabled = false }: ActionButtonProps ) =>
    disabled ? (
        <Button title={ label } variant="secondary" size="compact" isDestructive={ isDestructive } disabled>
            { label }
        </Button>
    ) : (
        <Button href={ href } title={ label } variant="secondary" size="compact" isDestructive={ isDestructive }>
            { label }
        </Button>
    );

export const Status = ( { settings }: { settings: RedisCache } ) => {
    const { status, getStatus, filesystemAllowed, filesystemWritable } = settings.connection;
    const isActive = status === true;

    const fileSystemLabel =
        filesystemWritable === true
            ? __( 'File System Writeable', 'redis-cache' )
            : ! filesystemAllowed
              ? __( 'File System Disabled', 'redis-cache' )
              : __( 'File System Not writeable', 'redis-cache' );

    const dropinClassName = settings.isDropinOutdated
        ? 'warning-circle'
        : settings.isCacheDropinValid
          ? 'active-circle'
          : 'error-circle';

    return (
        <Root className="status-card">
            <Content className="status-card__content">
                <div className="shrink-0">
                    <Icon
                        icon={ isActive ? CheckCircle : PowerOff }
                        size={ 40 }
                        className={ isActive ? 'green' : 'red' }
                    />
                </div>
                <div className="status-card__status">
                    <div className="status-card__features-stats">
                        <div className={ isActive ? 'active-circle' : 'error-circle' }>
                            { sprintf(
                                // translators: %s is the status we get back from the server.
                                __( 'Status %s', 'redis-cache' ),
                                getStatus,
                            ) }
                        </div>
                        <div className={ dropinClassName }>
                            { settings.isDropinOutdated
                                ? __( 'Drop-in outdated', 'redis-cache' )
                                : settings.isCacheDropinValid
                                  ? __( 'Drop-in valid', 'redis-cache' )
                                  : __( 'Drop-in invalid', 'redis-cache' ) }
                        </div>
                        <div className={ filesystemWritable === true ? 'active-circle' : 'error-circle' }>
                            { fileSystemLabel }
                        </div>
                    </div>
                </div>
                <ActionButtons settings={ settings } />
            </Content>
        </Root>
    );
};

const ActionButtons = ( { settings }: { settings: RedisCache } ) => {
    const { actions } = settings;

    if ( ! actions ) return null;

    const canUpdateDropin = settings.isDropinOutdated && settings.connection.filesystemAllowed;
    const canDisable =
        ! settings.isDropinOutdated && settings.isCacheDropinValid && settings.connection.filesystemAllowed;
    const showEnable = ! settings.isCacheDropinValid && ! settings.isRedisDisabled;
    const enableDisabled = settings.connection.filesystemWritable !== true || settings.connection.connection !== true;

    return (
        <div className="status-card__action-buttons">
            { settings.connection.status === true && (
                <ActionButton href={ actions[ 'flush-cache' ] } label={ __( 'Flush Cache', 'redis-cache' ) } />
            ) }
            { canUpdateDropin && (
                <ActionButton href={ actions[ 'update-dropin' ] } label={ __( 'Update Drop-in', 'redis-cache' ) } />
            ) }
            { canDisable && (
                <ActionButton
                    href={ actions[ 'disable-cache' ] }
                    label={ __( 'Disable Object Cache', 'redis-cache' ) }
                    isDestructive
                />
            ) }
            { showEnable && (
                <ActionButton
                    href={ actions[ 'enable-cache' ] }
                    label={ __( 'Enable Object Cache', 'redis-cache' ) }
                    disabled={ enableDisabled }
                />
            ) }
        </div>
    );
};
