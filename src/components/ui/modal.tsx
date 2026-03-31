import type { PropsWithChildren } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils';

interface ModalProps extends PropsWithChildren {
  isOpen: boolean;
  title?: string;
  onClose: () => void;
  className?: string;
}

export function Modal({ isOpen, title, onClose, className, children }: ModalProps) {
  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/45 px-4 py-6 backdrop-blur-sm">
      <button
        className="absolute inset-0 cursor-default"
        aria-label="Cerrar modal"
        onClick={onClose}
        type="button"
      />
      <div
        className={cn(
          'relative z-10 flex max-h-[calc(100vh-3rem)] w-full max-w-xl flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.22)]',
          className
        )}
      >
        {title ? <h2 className="mb-4 text-xl font-semibold text-ink">{title}</h2> : null}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>
      </div>
    </div>,
    document.body
  );
}
