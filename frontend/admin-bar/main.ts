import { initAdminBarFlush } from '@redis-cache/admin-bar/flush';

import '@redis-cache/admin-bar/style.css';

if ( document.readyState === 'loading' ) {
    document.addEventListener( 'DOMContentLoaded', initAdminBarFlush, { once: true } );
} else {
    initAdminBarFlush();
}
