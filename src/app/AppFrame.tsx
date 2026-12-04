import {
  ChevronDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FamilyLinksContext, type User } from '@/data';
import { DeleteAccountDialog } from '@/features/auth/DeleteAccount';
import { Brand } from '@/features/landing/sections/shared';
import { useProfile } from '@/features/profile/profile';
import { cn } from '@/lib/utils';
import { AppBackdrop } from './AppBackdrop';
import { HOME_PATH, LOGIN_PATH, PATIENT_SETTINGS_PATH } from './paths';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Current only on exactly this address. */
  end?: boolean;
}

export const SIDEBAR_KEY = 'vitalyn.sidebar';

function subscribe(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
}

const ITEM =
  'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-center text-xs font-medium transition-colors md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:px-3.5 md:text-left md:text-base';

const MENU_ITEM = 'min-h-11 rounded-xl px-3 text-base';

export interface AppFrameProps {
  user: User;
  /** Names the side navigation. */
  navLabel: string;
  items: readonly NavItem[];
  onSignOut: () => void;
  children: ReactNode;
}

/**
 * The frame of every signed-in screen: a side panel that stays put (a bottom bar
 * on a phone), and a top bar that draws in to a floating pill on scroll.
 */
export function AppFrame({ user, navLabel, items, onSignOut, children }: AppFrameProps) {
  const navigate = useNavigate();
  const scrolled = useSyncExternalStore(subscribe, () => window.scrollY > 24);
  const [collapsed, setCollapsed] = useState(
    () => window.localStorage.getItem(SIDEBAR_KEY) === 'collapsed',
  );
  const [deleting, setDeleting] = useState(false);
  const canDelete = useContext(FamilyLinksContext) !== null;
  const profile = useProfile(user.id);
  const name = (user.role === 'patient' && profile.name) || user.name;

  const toggle = () => {
    window.localStorage.setItem(SIDEBAR_KEY, collapsed ? 'open' : 'collapsed');
    setCollapsed(!collapsed);
  };
  const signOut = () => {
    onSignOut();
    navigate(LOGIN_PATH);
  };
  const itemShape = cn(ITEM, collapsed && 'md:justify-center md:px-0');
  const label = cn(collapsed && 'md:sr-only');
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="flex min-h-svh">
      <AppBackdrop />
      <a
        className="absolute -top-40 left-2 z-50 rounded-md border bg-background px-4 py-3 focus:top-2"
        href="#main"
      >
        Skip to content
      </a>
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t bg-white/95 p-2 backdrop-blur',
          'md:sticky md:inset-auto md:top-0 md:h-svh md:shrink-0 md:flex-col md:gap-2 md:border-t-0 md:border-r md:bg-white/75 md:p-4',
          'md:transition-[width] md:duration-300',
          collapsed ? 'md:w-22' : 'md:w-68',
        )}
      >
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand side panel' : 'Collapse side panel'}
          className={cn(
            'mb-4 hidden size-12 shrink-0 items-center justify-center rounded-2xl text-muted-foreground hover:bg-accent hover:text-foreground md:flex',
            collapsed ? 'self-center' : 'self-end',
          )}
        >
          <ToggleIcon aria-hidden="true" className="size-5" />
        </button>
        {items.length > 0 && (
        <nav
          aria-label={navLabel}
          className="contents md:flex md:min-h-0 md:flex-col md:gap-2 md:overflow-y-auto"
        >
          {items.map(({ to, label: text, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? text : undefined}
              className={({ isActive }) =>
                cn(
                  itemShape,
                  isActive
                    ? 'bg-green text-navy'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )
              }
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span className={label}>{text}</span>
            </NavLink>
          ))}
        </nav>
        )}
        <button
          type="button"
          onClick={signOut}
          title={collapsed ? 'Sign out' : undefined}
          className={cn(
            itemShape,
            'text-muted-foreground hover:bg-danger hover:text-danger-foreground md:mt-auto',
          )}
        >
          <LogOut aria-hidden="true" className="size-5 shrink-0" />
          <span className={label}>Sign out</span>
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header data-scrolled={scrolled} className="pointer-events-none sticky top-0 z-20">
          <div
            className={cn(
              'pointer-events-auto mx-auto flex items-center justify-between gap-3 border transition-all duration-300',
              scrolled
                ? 'w-[calc(100%-1.5rem)] max-w-5xl translate-y-4 rounded-full border-border bg-white/90 py-2 pr-2 pl-6 shadow-[0_10px_30px_rgba(31,107,71,0.16)] backdrop-blur md:w-[calc(100%-5rem)]'
                : 'w-full max-w-[200rem] translate-y-0 rounded-none border-transparent bg-transparent px-5 py-4 md:px-10',
            )}
          >
            <Link className="inline-flex min-h-12 items-center rounded-md" to={HOME_PATH[user.role]}>
              <Brand className="text-2xl" />
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={`Signed in as ${name}`}
                className="flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-full bg-white/80 py-1 pr-4 pl-1.5 font-medium hover:bg-white"
              >
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-green font-bold"
                >
                  {name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden truncate sm:block">{name}</span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className="w-60 rounded-2xl p-2">
                {user.role === 'patient' && (
                  <DropdownMenuItem
                    className={MENU_ITEM}
                    onSelect={() => navigate(PATIENT_SETTINGS_PATH)}
                  >
                    <Settings aria-hidden="true" />
                    Settings
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem className={MENU_ITEM} onSelect={signOut}>
                  <LogOut aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
                {canDelete && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      className={MENU_ITEM}
                      onSelect={() => setDeleting(true)}
                    >
                      <Trash2 aria-hidden="true" />
                      Delete account
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main
          id="main"
          className="app-content mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col px-5 pt-6 pb-32 md:px-10 md:pt-8 md:pb-20"
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
      <DeleteAccountDialog userId={user.id} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}
