import { createContext } from '@wordpress/element';
import type { ReactNode } from 'react';

import type { RedisCache, RedisCacheWidget } from '@redis-cache/types/rediscache';

export interface SettingsContextValue {
    settings: RedisCache | RedisCacheWidget;
}

export const SettingsContext = createContext< SettingsContextValue | null >( null );

export const SettingsContextProvider = ( {
    initialSettings,
    children,
}: {
    initialSettings: RedisCache | RedisCacheWidget;
    children: ReactNode;
} ) => <SettingsContext.Provider value={ { settings: initialSettings } }>{ children }</SettingsContext.Provider>;
