import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipState {
  text: string;
  anchorX: number;
  anchorY: number;
}

export const GlobalHoverTooltip: React.FC = () => {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const activeElRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isTouchRef = useRef(false);

  useEffect(() => {
    const clearPending = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const restoreTitle = (el: HTMLElement | null) => {
      if (!el) return;
      const saved = el.dataset.hoverTooltipTitle;
      if (saved !== undefined) {
        if (el.isConnected && !el.hasAttribute('title')) {
          el.setAttribute('title', saved);
        }
        delete el.dataset.hoverTooltipTitle;
      }
    };

    const hideAll = () => {
      clearPending();
      restoreTitle(activeElRef.current);
      activeElRef.current = null;
      setTooltip(null);
      setPos(null);
    };

    const handlePointerMove = (e: PointerEvent) => {
      isTouchRef.current = e.pointerType === 'touch';
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseOver = (e: MouseEvent) => {
      if (isTouchRef.current) return;
      const rawTarget = e.target;
      if (!(rawTarget instanceof Element)) return;

      const el = rawTarget.closest<HTMLElement>('[data-tip], [title]');
      if (!el) {
        if (activeElRef.current) hideAll();
        return;
      }

      if (activeElRef.current === el) return;

      clearPending();
      restoreTitle(activeElRef.current);

      const text = (el.getAttribute('data-tip') || el.getAttribute('title') || '').trim();
      if (!text) {
        activeElRef.current = null;
        setTooltip(null);
        return;
      }

      // Suppress duplicate native browser tooltip while hovered
      if (el.hasAttribute('title')) {
        el.dataset.hoverTooltipTitle = el.getAttribute('title') || '';
        el.removeAttribute('title');
      }

      activeElRef.current = el;
      const anchorX = e.clientX || el.getBoundingClientRect().left + 12;
      const anchorY = e.clientY || el.getBoundingClientRect().bottom;
      pointerPosRef.current = { x: anchorX, y: anchorY };

      timerRef.current = window.setTimeout(() => {
        if (activeElRef.current !== el || !el.isConnected) return;
        const rect = el.getBoundingClientRect();
        const px = pointerPosRef.current.x || rect.left + rect.width / 2;
        const py = pointerPosRef.current.y || rect.bottom;
        setTooltip({
          text,
          anchorX: px,
          anchorY: py,
        });
      }, 170);
    };

    const handleMouseOut = (e: MouseEvent) => {
      const current = activeElRef.current;
      if (!current) return;
      const related = e.relatedTarget as Node | null;
      if (related && current.contains(related)) return;
      hideAll();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hideAll();
      }
    };

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('mouseout', handleMouseOut, true);
    document.addEventListener('pointerdown', hideAll, true);
    document.addEventListener('scroll', hideAll, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('blur', hideAll);

    return () => {
      hideAll();
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('mouseout', handleMouseOut, true);
      document.removeEventListener('pointerdown', hideAll, true);
      document.removeEventListener('scroll', hideAll, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('blur', hideAll);
    };
  }, []);

  useLayoutEffect(() => {
    if (!tooltip || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const margin = 10;
    const offsetY = 18;
    let left = tooltip.anchorX + 10;
    let top = tooltip.anchorY + offsetY;

    if (left + rect.width > window.innerWidth - margin) {
      left = window.innerWidth - rect.width - margin;
    }
    if (left < margin) {
      left = margin;
    }
    if (top + rect.height > window.innerHeight - margin) {
      top = Math.max(margin, tooltip.anchorY - rect.height - 10);
    }

    setPos({ left, top });
  }, [tooltip]);

  if (!tooltip) return null;

  return createPortal(
    <div
      ref={boxRef}
      role="tooltip"
      aria-hidden="true"
      className="pointer-events-none fixed z-[9999] max-w-[380px] rounded-[4px] border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-[13px] leading-snug font-normal text-[#1e293b] shadow-[0_6px_18px_rgba(0,0,0,0.32)] transition-opacity duration-75"
      style={{
        left: pos ? `${pos.left}px` : `${tooltip.anchorX + 10}px`,
        top: pos ? `${pos.top}px` : `${tooltip.anchorY + 18}px`,
        opacity: pos ? 1 : 0,
      }}
    >
      {tooltip.text}
    </div>,
    document.body
  );
};
