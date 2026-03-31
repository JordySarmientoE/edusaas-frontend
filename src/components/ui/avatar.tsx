import { UserCircle2 } from 'lucide-react';
import { resolveBackendAssetUrl } from '../../api/client';
import { cn } from '../../lib/utils';

interface UserAvatarProps {
  src?: string | null;
  alt?: string;
  name?: string | null;
  className?: string;
  imageClassName?: string;
}

export function UserAvatar({ src, alt, name, className, imageClassName }: UserAvatarProps) {
  const resolvedSrc = resolveBackendAssetUrl(src);
  const initials = (name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (resolvedSrc) {
    return (
      <div className={cn('overflow-hidden rounded-2xl bg-slate-100', className)}>
        <img
          src={resolvedSrc}
          alt={alt ?? name ?? 'Avatar de usuario'}
          className={cn('h-full w-full object-cover', imageClassName)}
        />
      </div>
    );
  }

  return (
    <div className={cn('flex items-center justify-center rounded-2xl bg-slate-100 text-slate-500', className)}>
      {initials ? (
        <span className="text-sm font-semibold text-slate-700">{initials}</span>
      ) : (
        <UserCircle2 className="h-6 w-6" />
      )}
    </div>
  );
}
