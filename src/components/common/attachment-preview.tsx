import { useMemo, useState } from 'react';
import { resolveBackendAssetUrl } from '../../api/client';
import type { FileAttachment } from '../../types/domain';
import { Button } from '../ui/button';
import { Modal } from '../ui/modal';

function getAttachmentUrl(attachment: FileAttachment) {
  return resolveBackendAssetUrl(attachment.url) ?? attachment.url;
}

function getFileExtension(name: string) {
  const parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1]?.toLowerCase() ?? '' : '';
}

function getPreviewKind(attachment: FileAttachment) {
  const mimeType = attachment.mimeType?.toLowerCase() ?? '';
  const extension = getFileExtension(attachment.name);

  if (mimeType.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(extension)) {
    return 'image' as const;
  }

  if (
    (mimeType === 'application/pdf' || extension === 'pdf') &&
    attachment.provider !== 'cloudinary'
  ) {
    return 'pdf' as const;
  }

  return 'unsupported' as const;
}

function AttachmentPreviewModal({
  attachment,
  onClose
}: {
  attachment: FileAttachment | null;
  onClose: () => void;
}) {
  const resolvedUrl = useMemo(() => (attachment ? getAttachmentUrl(attachment) : null), [attachment]);
  const previewKind = attachment ? getPreviewKind(attachment) : 'unsupported';

  return (
    <Modal
      isOpen={Boolean(attachment)}
      onClose={onClose}
      title={attachment ? `Vista previa: ${attachment.name}` : 'Vista previa'}
      className="max-w-5xl"
    >
      {attachment && resolvedUrl ? (
        <div className="space-y-4">
          {previewKind === 'image' ? (
            <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-slate-50 p-3">
              <img src={resolvedUrl} alt={attachment.name} className="max-h-[70vh] w-full rounded-[18px] object-contain" />
            </div>
          ) : null}

          {previewKind === 'pdf' ? (
            <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-slate-50">
              <iframe src={resolvedUrl} title={attachment.name} className="h-[70vh] w-full" />
            </div>
          ) : null}

          {previewKind === 'unsupported' ? (
            <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
              <p className="font-medium text-ink">Este archivo no se puede mostrar dentro de la plataforma.</p>
              <p className="mt-2">Ábrelo o descárgalo para revisarlo correctamente.</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-semibold text-ink transition hover:border-slate-300"
            >
              Abrir / descargar
            </a>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export function AttachmentList({ attachments }: { attachments: FileAttachment[] }) {
  const [activeAttachment, setActiveAttachment] = useState<FileAttachment | null>(null);

  if (attachments.length === 0) {
    return null;
  }

  return (
    <>
      <div className="space-y-2">
        {attachments.map((attachment) => {
          const resolvedUrl = getAttachmentUrl(attachment);

          return (
            <div
              key={attachment.key}
              className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{attachment.name}</p>
                <p className="text-xs text-slate-400">{attachment.mimeType || 'Archivo adjunto'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-9 px-3 text-xs"
                  onClick={() => setActiveAttachment(attachment)}
                >
                  Vista previa
                </Button>
                <a
                  href={resolvedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center justify-center rounded-2xl border border-slate-200 bg-white px-3 text-xs font-semibold text-ink transition hover:border-slate-300"
                >
                  Descargar
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <AttachmentPreviewModal attachment={activeAttachment} onClose={() => setActiveAttachment(null)} />
    </>
  );
}
