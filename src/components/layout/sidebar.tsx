import { School } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { getNavigationForRole } from '../../lib/navigation';
import { cn } from '../../lib/utils';
import { getRoleLabel } from '../../lib/role-labels';
import { UserAvatar } from '../ui/avatar';

interface SidebarProps {
  isOpen?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ isOpen = true, onNavigate }: SidebarProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const links = getNavigationForRole(user?.role);

  return (
    <aside
      className={cn(
        'w-full rounded-[28px] bg-ink px-5 py-6 text-white shadow-[0_20px_60px_rgba(15,23,42,0.35)] md:block md:w-72 md:min-w-72',
        isOpen ? 'flex flex-col' : 'hidden'
      )}
    >
      <div className="mb-8 flex items-center gap-3">
        <div className="relative">
          {theme.logoUrl ? (
            <img
              src={theme.logoUrl}
              alt={theme.schoolName}
              className="h-12 w-12 rounded-2xl bg-white/10 object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
              <School className="h-6 w-6" />
            </div>
          )}
          <div className="absolute -bottom-2 -right-2 rounded-full border-2 border-ink bg-white p-0.5">
            <UserAvatar
              src={user?.avatarUrl}
              name={user?.email ?? 'Usuario'}
              className="h-6 w-6 rounded-full bg-slate-100"
            />
          </div>
        </div>
        <div>
          <p className="text-lg font-semibold">{theme.schoolName}</p>
          <p className="text-xs uppercase tracking-[0.18em] text-white/60">{getRoleLabel(user?.role)}</p>
        </div>
      </div>

      <nav className="space-y-2">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition',
                  isActive ? 'bg-white text-ink' : 'text-white/70 hover:bg-white/10 hover:text-white'
                )
              }
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
