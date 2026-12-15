import { useEffect, useEffectEvent, useRef } from 'react';

const modalStack = [];
const focusable = 'a[href], button, input, select, textarea, [tabindex]';

export default function useMotionDismiss(onDismiss) {
    const elementRef = useRef(null);
    const closing = useRef(false);

    useEffect(() => () => {
        closing.current = false;
    }, []);

    async function dismiss() {
        if (closing.current) return;
        const element = elementRef.current;
        if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            onDismiss();
            return;
        }

        closing.current = true;
        element.dataset.closing = 'true';
        const animations = element.getAnimations({ subtree: true }).filter(
            animation => ['cmp-dialog-out', 'cmp-overlay-out'].includes(animation.animationName),
        );
        await Promise.allSettled(animations.map(animation => animation.finished));
        if (closing.current && element.isConnected) onDismiss();
    }

    const dismissFromKeyboard = useEffectEvent(() => dismiss());

    useEffect(() => {
        const overlay = elementRef.current;
        const dialog = overlay?.querySelector('[aria-modal="true"]');
        if (!dialog) return; // Native dialogs manage their own focus.

        const trigger = document.activeElement;
        const controls = () => [...dialog.querySelectorAll(focusable)].filter(control =>
            control.tabIndex >= 0 && !control.matches(':disabled') &&
            !control.closest('[inert]') && control.getClientRects().length &&
            getComputedStyle(control).visibility === 'visible',
        );
        const isTop = () => modalStack.at(-1) === dialog;
        dialog.tabIndex = -1;
        modalStack.push(dialog);
        (controls()[0] ?? dialog).focus();

        function keepFocus(event) {
            if (isTop() && !dialog.contains(event.target)) (controls()[0] ?? dialog).focus();
        }

        function handleKey(event) {
            if (!isTop() || event.defaultPrevented) return;
            if (event.key === 'Escape' && dialog.dataset.busy !== 'true') {
                event.preventDefault();
                dismissFromKeyboard();
            }
            if (event.key !== 'Tab') return;
            const items = controls();
            const index = items.indexOf(document.activeElement);
            if (!items.length || index === -1 || (event.shiftKey ? index === 0 : index === items.length - 1)) {
                event.preventDefault();
                (items[event.shiftKey ? items.length - 1 : 0] ?? dialog).focus();
            }
        }

        document.addEventListener('focusin', keepFocus);
        document.addEventListener('keydown', handleKey);
        return () => {
            const wasTop = isTop();
            modalStack.splice(modalStack.indexOf(dialog), 1);
            document.removeEventListener('focusin', keepFocus);
            document.removeEventListener('keydown', handleKey);
            if (wasTop && trigger?.isConnected) trigger.focus({ preventScroll: true });
        };
    }, []);

    return [elementRef, dismiss];
}
