import { Menu, X } from 'lucide-react';
import { useState, type PropsWithChildren } from 'react';
import { Button } from '../ui/button';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export function AppShell({ children }: PropsWithChildren) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(var(--color-primary),0.16),_transparent_34%),linear-gradient(180deg,#f4f7fb_0%,#e7f1fb_100%)] px-3 py-4 md:p-6">
      <div className="mx-auto mb-3 flex max-w-[1580px] justify-end md:hidden">
        <Button variant="secondary" className="gap-2" onClick={() => setIsSidebarOpen((current) => !current)}>
          {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          Menú
        </Button>
      </div>
      <div className="mx-auto flex max-w-[1580px] flex-col gap-5 md:flex-row md:gap-6">
        <Sidebar isOpen={isSidebarOpen} onNavigate={() => setIsSidebarOpen(false)} />
        <div className="min-w-0 flex-1 space-y-4">
          <Topbar />
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
}
