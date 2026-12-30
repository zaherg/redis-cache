import { useContext } from '@wordpress/element';

import { SettingsContext } from '@redis-cache/settings/data/settings';
import type { RedisCache, RedisCacheWidget } from '@redis-cache/types/rediscache';

export const useWidgetSettings = (): { settings: RedisCacheWidget } => {
    const context = useContext( SettingsContext );

    if ( context === null ) {
        throw new Error( 'useWidgetSettings must be used within a SettingsContextProvider.' );
    }

    return { settings: context.settings };
};

export const useSettings = (): { settings: RedisCache } => {
    const context = useContext( SettingsContext );

    if ( context === null ) {
        throw new Error( 'useSettings must be used within a SettingsContextProvider.' );
    }

    if ( ! ( 'isCacheDropinValid' in context.settings ) ) {
        throw new Error( 'useSettings requires full settings data from the Redis Object Cache settings screen.' );
    }

    return { settings: context.settings };
};
