import React, { useState, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useAuth } from './context/AuthContext.js';
import { useFinanceStore } from './store/useFinanceStore.js';
import { Navbar, ActiveTab, workspacePages } from './components/Navbar.js';
import { DashboardSummary } from './components/DashboardSummary.js';
import { ExpenseTracker } from './components/ExpenseTracker.js';
import { SubscriptionsManager } from './components/SubscriptionsManager.js';
import { LendingManager } from './components/LendingManager.js';
import { AnalyticsView } from './components/AnalyticsView.js';
import { TodoAndGoals } from './components/TodoAndGoals.js';
import { GeminiExpenseChatbot } from './components/GeminiExpenseChatbot.js';
import { ExcelImportExportModals } from './components/ExcelImportExportModals.js';
import { DashboardSkeleton } from './components/Skeletons.js';
import { AuthModal } from './components/AuthModal.js';
import { ArrowUpRight, CalendarDays, Wallet } from 'lucide-react';

export const App: React.FC = () => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { isSyncing, initialize, syncWithServer, categories, transactions } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  const [isOpenAddExpenseModal, setIsOpenAddExpenseModal] = useState(false);
  const [isOpenExportModal, setIsOpenExportModal] = useState(false);
  const [isOpenImportModal, setIsOpenImportModal] = useState(false);
  const openAddExpense = () => {
    setActiveTab('expenses');
    setIsOpenAddExpenseModal(true);
  };

  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      lenis.current?.destroy();
      lenis.current = motion.matches ? null : new Lenis({ autoRaf: true, allowNestedScroll: true, naiveDimensions: true, lerp: 0.12 });
    };
    update();
    motion.addEventListener('change', update);
    return () => {
      motion.removeEventListener('change', update);
      lenis.current?.destroy();
      lenis.current = null;
    };
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        initialize();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [initialize]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncWithServer();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [syncWithServer]);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (lenis.current) lenis.current.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [activeTab]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] text-white flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center animate-pulse mb-3">
          <Wallet className="w-6 h-6 text-white" />
        </div>
        <p className="text-xs font-semibold text-gray-400">Loading ExpenseAI...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="auth-layout">
        <section className="auth-intro">
          <div className="workspace-brand"><span className="brand-mark"><Wallet size={22} /></span><span>Expense<span className="brand-accent">AI</span></span></div>
          <div className="auth-copy">
            <h1>Know where <br />your money goes.</h1>
            <p>Track spending, review past months, and plan what comes next.</p>
          </div>
          <div className="auth-motif" aria-hidden="true" />
        </section>
        <div className="auth-form"><AuthModal /></div>
      </main>
    );
  }

  const page = workspacePages[activeTab];
  const month = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="workspace-shell">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} onAddExpense={openAddExpense} />
      <main className="workspace-main" id="main-content">
        <div className="workspace-topline">
          <span>Personal finance <span aria-hidden="true">/</span> {page.label}</span>
          <span><CalendarDays size={15} /> {month}</span>
        </div>
        <header className="page-heading">
          <div>
            <h1>{page.label}</h1>
            <p>{page.description}</p>
          </div>
          {activeTab === 'dashboard' && (
            <div className="page-actions">
              <button className="secondary-button" onClick={() => setActiveTab('analytics')}>View analytics <ArrowUpRight size={16} /></button>
            </div>
          )}
        </header>
        {isSyncing && transactions.length === 0 ? (
          <DashboardSkeleton />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardSummary
                onOpenExportModal={() => setIsOpenExportModal(true)}
                onOpenImportModal={() => setIsOpenImportModal(true)}
                onNavigateToAi={() => setActiveTab('ai')}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpenseTracker
                isOpenAddModal={isOpenAddExpenseModal}
                setIsOpenAddModal={setIsOpenAddExpenseModal}
              />
            )}

            {activeTab === 'analytics' && <AnalyticsView token={localStorage.getItem('pfinance_token') || 'demo_guest_token'} />}

            {activeTab === 'subscriptions' && <SubscriptionsManager />}

            {activeTab === 'lendings' && <LendingManager />}

            {activeTab === 'goals' && <TodoAndGoals />}

            {activeTab === 'ai' && <GeminiExpenseChatbot />}
          </>
        )}
      </main>

      <ExcelImportExportModals
        token={localStorage.getItem('pfinance_token') || 'demo_guest_token'}
        transactions={transactions}
        categories={categories}
        isOpenExport={isOpenExportModal}
        setIsOpenExport={setIsOpenExportModal}
        isOpenImport={isOpenImportModal}
        setIsOpenImport={setIsOpenImportModal}
        onImportSuccess={() => initialize()}
      />
    </div>
  );
};

export default App;
