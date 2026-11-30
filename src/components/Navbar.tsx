import {
  ArrowUpRight, BarChart3, Bot, CheckSquare, HandCoins, LayoutDashboard,
  LogOut, Plus, Receipt, Repeat, Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

export type ActiveTab = 'dashboard' | 'expenses' | 'analytics' | 'subscriptions' | 'lendings' | 'goals' | 'ai';

export const workspacePages = {
  dashboard: { label: 'Overview', description: 'Track spending, stay on budget, and manage your finances.', icon: LayoutDashboard },
  expenses: { label: 'Expenses', description: 'Find, filter, and manage your transactions.', icon: Receipt },
  analytics: { label: 'Analytics', description: 'Explore spending by period, category, and payment method.', icon: BarChart3 },
  subscriptions: { label: 'Subscriptions', description: 'Keep track of recurring payments and upcoming renewals.', icon: Repeat },
  lendings: { label: 'Lending & EMI', description: 'Manage money lent, money borrowed, and installment payments.', icon: HandCoins },
  goals: { label: 'Goals & tasks', description: 'Track savings targets and financial to-dos.', icon: CheckSquare },
  ai: { label: 'AI assistant', description: 'Ask about your finances or log an expense in your own words.', icon: Bot },
};

const navGroups: { label: string; tabs: ActiveTab[] }[] = [
  { label: 'Workspace', tabs: ['dashboard', 'expenses', 'analytics'] },
  { label: 'Planning', tabs: ['subscriptions', 'lendings', 'goals'] },
  { label: 'Assistant', tabs: ['ai'] },
];

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onAddExpense: () => void;
}

export function Navbar({ activeTab, setActiveTab, onAddExpense }: NavbarProps) {
  const { user, logout } = useAuth();
  const accountName = user?.name || 'Your account';

  return (
    <header className="workspace-nav">
      <button className="workspace-brand" onClick={() => setActiveTab('dashboard')}>
        <span className="brand-mark"><Wallet size={21} /></span>
        <span>Expense<span className="brand-accent">AI</span></span>
      </button>
      <div className="workspace-account">
        <span className="account-avatar" aria-hidden="true">{accountName.slice(0, 1).toUpperCase()}</span>
        <span className="account-name" title={accountName}>{accountName}</span>
        <button className="icon-button" onClick={logout} aria-label="Log out" title="Log out"><LogOut size={17} /></button>
      </div>
      <nav className="workspace-menu" aria-label="Main navigation">
        {navGroups.map(({ label, tabs }) => (
          <div className="workspace-menu-group" key={label}>
            <p>{label}</p>
            {tabs.map((tab) => {
              const { icon: Icon, label: tabLabel } = workspacePages[tab];
              return (
                <button key={tab} className="workspace-link" aria-current={activeTab === tab ? 'page' : undefined} onClick={() => setActiveTab(tab)}>
                  <Icon size={17} />
                  <span>{tabLabel}</span>
                  {tab === 'ai' && <ArrowUpRight className="workspace-link-arrow" size={14} />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <button className="primary-button workspace-add" aria-label="Add expense" title="Add expense" onClick={onAddExpense}><Plus size={17} /> <span>Add expense</span></button>
    </header>
  );
}
