import { initNoticeDismissal } from '@redis-cache/utils/dismiss-notices';

if ( document.readyState === 'loading' ) {
    document.addEventListener( 'DOMContentLoaded', initNoticeDismissal, { once: true } );
} else {
    initNoticeDismissal();
}
