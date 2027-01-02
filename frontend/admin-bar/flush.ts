const flushLinkSelector = '#wp-admin-bar-redis-cache-flush > a';
const adminBarNodeSelector = '#wp-admin-bar-redis-cache';
const desktopLabelSelector = '.ab-item:first-child';
const mobileMediaQuery = '(max-width: 782px)';
const statusResetDelayMs = 3000;

export const initAdminBarFlush = (): void => {
    const settings = window.rediscache_admin_bar;
    if ( ! settings ) {
        return;
    }

    const element = document.querySelector< HTMLAnchorElement >( flushLinkSelector );
    if ( ! element ) {
        return;
    }

    let isFlushing = false;
    let resetTimer: number | undefined;
    let resetTarget: HTMLElement | undefined;

    const restoreLabel = ( target: HTMLElement, fallback: string ): void => {
        target.textContent = target.dataset.text ?? fallback;
    };

    element.addEventListener( 'click', async ( event ) => {
        event.preventDefault();

        if ( isFlushing ) {
            return;
        }

        const node = document.querySelector< HTMLElement >( adminBarNodeSelector );
        if ( ! node ) {
            return;
        }

        const mobile = window.matchMedia( mobileMediaQuery ).matches;
        const textNode = mobile ? element : node.querySelector< HTMLElement >( desktopLabelSelector );
        if ( ! textNode ) {
            return;
        }

        if ( resetTimer !== undefined ) {
            window.clearTimeout( resetTimer );
            resetTimer = undefined;

            if ( resetTarget && resetTarget !== textNode && resetTarget.dataset.text ) {
                resetTarget.textContent = resetTarget.dataset.text;
            }

            resetTarget = undefined;
        }

        const originalText = textNode.dataset.text ?? textNode.textContent ?? '';
        if ( ! textNode.dataset.text ) {
            textNode.dataset.text = originalText;
        }

        if ( ! mobile ) {
            node.classList.remove( 'hover' );
        }

        isFlushing = true;
        textNode.textContent = settings.l10n.flushing;

        try {
            const data = new FormData();
            data.append( 'action', 'roc_flush_cache' );
            data.append( 'nonce', settings.nonce );

            const response = await fetch( settings.ajaxurl, {
                method: 'POST',
                body: data,
            } );

            textNode.textContent = await response.text();

            resetTarget = textNode;
            resetTimer = window.setTimeout( () => {
                restoreLabel( textNode, originalText );
                resetTimer = undefined;
                resetTarget = undefined;
            }, statusResetDelayMs );
        } catch ( error ) {
            restoreLabel( textNode, originalText );
            const message = error instanceof Error ? error.message : String( error );
            window.alert( `${ settings.l10n.flushFailed } ${ message }` );
        } finally {
            isFlushing = false;
        }
    } );
};
