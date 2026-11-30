import { localDateKey, monthBounds } from '../lib/reportDates.js';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useFinanceStore } from '../store/useFinanceStore.js';
import { Transaction, PaymentMode } from '../types.js';
import { paymentOptions, renderCategoryIcon, renderPaymentModeBadge } from '../lib/categoryIcons.jsx';
import {
  Plus,
  ReceiptText,
  Search,
  X,
  Edit2,
  Trash2,
  Calendar,
  AlertTriangle,
  Tag,
} from 'lucide-react';
import { CustomSubcategoryModal } from './CustomSubcategoryModal.js';

interface ExpenseTrackerProps {
  isOpenAddModal: boolean;
  setIsOpenAddModal: (open: boolean) => void;
}

export const ExpenseTracker: React.FC<ExpenseTrackerProps> = ({
  isOpenAddModal,
  setIsOpenAddModal,
}) => {
  const { transactions, categories, addTransaction, updateTransaction, deleteTransaction } =
    useFinanceStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [selectedSubcategoryFilter, setSelectedSubcategoryFilter] = useState('');
  const [selectedPaymentModeFilter, setSelectedPaymentModeFilter] = useState('');
  const [selectedTagFilter, setSelectedTagFilter] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isCustomSubModalOpen, setIsCustomSubModalOpen] = useState(false);

  // Form State
  const [formCategoryId, setFormCategoryId] = useState(categories[0]?.id || '');
  const [formSubcategoryId, setFormSubcategoryId] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formPaymentMode, setFormPaymentMode] = useState<PaymentMode>('UPI');
  const [formDate, setFormDate] = useState(localDateKey(new Date()));
  const [formDescription, setFormDescription] = useState('');
  const [formTagInput, setFormTagInput] = useState('');
  const [formTags, setFormTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const expenseDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (isOpenAddModal && expenseDialog.current && !expenseDialog.current.open) {
      expenseDialog.current.showModal();
    }
  }, [isOpenAddModal]);

  const currentFormCategory = useMemo(() => {
    return categories.find((c) => c.id === formCategoryId) || categories[0];
  }, [categories, formCategoryId]);

  const availableSubcategories = currentFormCategory?.subcategories || [];

  const resetExpenseForm = () => {
    setFormError('');
    setEditingTransaction(null);
    const cat = categories[0];
    setFormCategoryId(cat?.id || '');
    setFormSubcategoryId(cat?.subcategories?.[0]?.id || '');
    setFormAmount('');
    setFormPaymentMode('UPI');
    setFormDate(localDateKey(new Date()));
    setFormDescription('');
    setFormTags([]);
    setFormTagInput('');
  };

  const closeExpenseModal = () => {
    expenseDialog.current?.close();
    resetExpenseForm();
    setIsOpenAddModal(false);
  };

  const openModalForNew = () => {
    resetExpenseForm();
    setIsOpenAddModal(true);
  };

  const openModalForEdit = (tx: Transaction) => {
    setFormError('');
    setEditingTransaction(tx);
    setFormCategoryId(tx.categoryId);
    setFormSubcategoryId(tx.subcategoryId);
    setFormAmount(String(tx.amount));
    setFormPaymentMode(tx.paymentMode);
    setFormDate(tx.date);
    setFormDescription(tx.description || '');
    setFormTags(tx.tags || []);
    setFormTagInput('');
    setIsOpenAddModal(true);
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && formTagInput.trim()) {
      e.preventDefault();
      const newTag = formTagInput.trim().toLowerCase().replace(/,/g, '');
      if (newTag && !formTags.includes(newTag)) {
        setFormTags([...formTags, newTag]);
      }
      setFormTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormTags(formTags.filter((t) => t !== tagToRemove));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(formAmount);
    if (!currentFormCategory) return;
    if (!Number.isFinite(amount) || amount === 0) {
      setFormError('Enter an amount other than zero.');
      return;
    }

    setFormError('');

    setIsSubmitting(true);
    try {
      const payload = {
        categoryId: currentFormCategory.id,
        subcategoryId: formSubcategoryId || availableSubcategories[0]?.id || '',
        amount,
        paymentMode: formPaymentMode,
        date: formDate,
        description: formDescription.trim() || null,
        tags: formTags,
      };

      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }

      closeExpenseModal();
    } catch (err) {
      console.error('Error saving transaction', err);
      setFormError('Couldn’t save this expense. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesDesc = tx.description?.toLowerCase().includes(query);
        const matchesCat = tx.categoryName?.toLowerCase().includes(query);
        const matchesSub = tx.subcategoryName?.toLowerCase().includes(query);
        const matchesTag = tx.tags.some((t) => t.toLowerCase().includes(query));
        if (!matchesDesc && !matchesCat && !matchesSub && !matchesTag) return false;
      }

      if (selectedCategoryFilter && tx.categoryId !== selectedCategoryFilter) return false;
      if (selectedSubcategoryFilter && tx.subcategoryId !== selectedSubcategoryFilter) return false;
      if (selectedPaymentModeFilter && tx.paymentMode !== selectedPaymentModeFilter) return false;
      if (selectedTagFilter && !tx.tags.includes(selectedTagFilter)) return false;
      if (startDateFilter && tx.date < startDateFilter) return false;
      if (endDateFilter && tx.date > endDateFilter) return false;

      return true;
    });
  }, [
    transactions,
    searchQuery,
    selectedCategoryFilter,
    selectedSubcategoryFilter,
    selectedPaymentModeFilter,
    selectedTagFilter,
    startDateFilter,
    endDateFilter,
  ]);

  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    filteredTransactions.forEach((tx) => {
      if (!groups[tx.date]) groups[tx.date] = [];
      groups[tx.date].push(tx);
    });
    return Object.entries(groups).sort(
      ([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime()
    );
  }, [filteredTransactions]);

  const changeExpensePeriod = (offset: number) => {
    const month = new Date();
    month.setDate(1);
    month.setMonth(month.getMonth() + offset);
    const bounds = monthBounds(localDateKey(month).slice(0, 7));
    if (!bounds) return;
    setStartDateFilter(bounds.startDate);
    setEndDateFilter(bounds.endDate);
  };

  const filteredTotal = filteredTransactions.reduce((total, transaction) => total + transaction.amount, 0);
  const formattedTotal = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(filteredTotal);
  const currentFilterCategory = categories.find((c) => c.id === selectedCategoryFilter);

  return (
    <div className="space-y-6">
      <CustomSubcategoryModal
        isOpen={isCustomSubModalOpen}
        onClose={() => setIsCustomSubModalOpen(false)}
      />

      {/* Filter Header Bar */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#8B8B94]" />
            <input
              type="text"
              placeholder="Search description, subcategory..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 glass-input text-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-[#8B8B94] hover:text-[#F5F5F7]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setIsCustomSubModalOpen(true)}
              className="py-2.5 px-3.5 rounded-xl bg-white/5 border border-white/10 text-[#F5F5F7] text-xs font-semibold flex items-center gap-1.5 hover:bg-white/10 transition-all"
            >
              <Tag className="w-3.5 h-3.5 text-[var(--accent)]" /> Custom Subcategory
            </button>
            <button
              onClick={openModalForNew}
              className="py-2.5 px-4 rounded-xl gradient-positive text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" /> Add Expense
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button className="secondary-button" onClick={() => changeExpensePeriod(0)}>This month</button>
          <button className="secondary-button" onClick={() => changeExpensePeriod(-1)}>Last month</button>
          {(startDateFilter || endDateFilter) && (
            <button className="secondary-button" onClick={() => { setStartDateFilter(''); setEndDateFilter(''); }}>Clear dates</button>
          )}
        </div>
        <div className="grid grid-cols-1 min-[410px]:grid-cols-2 xl:grid-cols-4 gap-3 border-t border-[var(--line)] pt-4">
          <label className="field-label">
            <span>Category</span>
            <select className="glass-input expense-select" value={selectedCategoryFilter} onChange={(event) => {
              setSelectedCategoryFilter(event.target.value);
              setSelectedSubcategoryFilter('');
            }}>
              <option value="">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="field-label">
            <span>Subcategory</span>
            <select className="glass-input expense-select" value={selectedSubcategoryFilter} disabled={!currentFilterCategory} onChange={(event) => setSelectedSubcategoryFilter(event.target.value)}>
              <option value="">{currentFilterCategory ? 'All subcategories' : 'Choose a category first'}</option>
              {currentFilterCategory?.subcategories.map((subcategory) => <option key={subcategory.id} value={subcategory.id}>{subcategory.name === 'No specific subcategory' ? 'General' : subcategory.name}</option>)}
            </select>
          </label>
          <label className="field-label">
            <span>Start date</span>
            <input className="glass-input" type="date" value={startDateFilter} onChange={(event) => setStartDateFilter(event.target.value)} />
          </label>
          <label className="field-label">
            <span>End date</span>
            <input className="glass-input" type="date" min={startDateFilter || undefined} value={endDateFilter} onChange={(event) => setEndDateFilter(event.target.value)} />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3" aria-live="polite">
        <span className="text-sm text-gray-400">{filteredTransactions.length} {filteredTransactions.length === 1 ? 'transaction' : 'transactions'}</span>
        <strong className="tabular-nums">{formattedTotal}</strong>
      </div>

      {/* Transaction List */}
      {groupedTransactions.length > 0 ? (
        <div className="space-y-4">
          {groupedTransactions.map(([date, items]) => {
            const dateObj = new Date(date);
            const formattedDate = dateObj.toLocaleDateString('en-US', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            const dayTotal = items.reduce((sum, i) => sum + i.amount, 0);

            return (
              <div key={date} className="space-y-2">
                <div className="flex items-center justify-between px-2 text-xs font-semibold text-[#8B8B94]">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" /> {formattedDate}
                  </span>
                  <span className="text-[#F5F5F7]">Daily Total: ₹{dayTotal.toFixed(2)}</span>
                </div>

                <div className="glass-card divide-y divide-white/5 overflow-hidden">
                  {items.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3.5 flex items-center justify-between hover:bg-white/[0.02] transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="expense-icon shrink-0">
                          {renderCategoryIcon(tx.categoryIcon || 'Grid')}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-[#F5F5F7]">
                              {tx.description || tx.subcategoryName || tx.categoryName}
                            </h4>
                            {renderPaymentModeBadge(tx.paymentMode)}
                          </div>
                          <p className="text-[11px] text-[#8B8B94] mt-0.5">
                            {tx.categoryName} • <span className="text-[var(--accent)] font-semibold">{tx.subcategoryName}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-extrabold text-[#FB7185]">
                          -₹{tx.amount.toFixed(2)}
                        </span>
                        <div className="opacity-80 group-hover:opacity-100 flex items-center gap-1 transition-all">
                          <button
                            onClick={() => openModalForEdit(tx)}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-[#8B8B94] hover:text-[var(--accent)]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteTransaction(tx.id)}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-[#8B8B94] hover:text-[#FB7185]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-card p-12 text-center text-[#8B8B94]">
          <AlertTriangle className="w-8 h-8 text-[#8B8B94] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#F5F5F7]">No transactions found</p>
          <p className="text-xs text-[#8B8B94] mt-1">
            Try adjusting your filters or click "+ Add Expense" to record a transaction.
          </p>
        </div>
      )}

      {isOpenAddModal && (
        <dialog
          ref={expenseDialog}
          className="expense-dialog"
          aria-labelledby="expense-dialog-title"
          data-lenis-prevent
          onCancel={(event) => { event.preventDefault(); if (!isSubmitting) closeExpenseModal(); }}
        >
          <header className="expense-dialog-header">
            <span className="expense-icon"><ReceiptText size={20} aria-hidden="true" /></span>
            <div>
              <h3 id="expense-dialog-title">{editingTransaction ? 'Edit Expense' : 'Add New Expense'}</h3>
              <p>{editingTransaction ? 'Update the details for this transaction.' : 'Record a payment in your expense history.'}</p>
            </div>
            <button type="button" onClick={closeExpenseModal} disabled={isSubmitting} aria-label="Close expense form" className="icon-button">
              <X size={20} />
            </button>
          </header>

          <form onSubmit={handleFormSubmit}>
            <div className="expense-dialog-fields">
              <div className="expense-fields-grid">
                <label className="field-label">
                  <span>Amount (INR)</span>
                  <span className="expense-amount">
                    <span aria-hidden="true">₹</span>
                    <input className="glass-input" type="number" inputMode="decimal" step="0.01" required placeholder="0.00" value={formAmount} onChange={(event) => setFormAmount(event.target.value)} autoFocus />
                  </span>
                </label>
                <label className="field-label">
                  <span>Transaction date</span>
                  <input className="glass-input" type="date" required value={formDate} onChange={(event) => setFormDate(event.target.value)} />
                </label>
                <label className="field-label">
                  <span>Category</span>
                  <select className="glass-input expense-select" required value={currentFormCategory?.id || ''} onChange={(event) => {
                    const category = categories.find((item) => item.id === event.target.value);
                    setFormCategoryId(event.target.value);
                    setFormSubcategoryId(category?.subcategories[0]?.id || '');
                  }}>
                    {categories.length === 0 && <option value="">No categories available</option>}
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>
                <label className="field-label">
                  <span>Subcategory</span>
                  <select className="glass-input expense-select" disabled={availableSubcategories.length === 0} value={formSubcategoryId || availableSubcategories[0]?.id || ''} onChange={(event) => setFormSubcategoryId(event.target.value)}>
                    {availableSubcategories.length === 0 && <option value="">No subcategories</option>}
                    {availableSubcategories.map((subcategory) => <option key={subcategory.id} value={subcategory.id}>{subcategory.name === 'No specific subcategory' ? 'General' : subcategory.name}</option>)}
                  </select>
                </label>
              </div>

              <fieldset className="expense-payment">
                <legend>Payment method</legend>
                <div className="expense-payment-grid">
                  {paymentOptions.map(({ value, label, icon: Icon }) => (
                    <label key={value} className="expense-payment-option">
                      <input type="radio" name="expense-payment" value={value} checked={formPaymentMode === value} onChange={() => setFormPaymentMode(value)} />
                      <Icon size={16} aria-hidden="true" />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="field-label">
                <span>Description <span className="font-normal">· Optional</span></span>
                <input className="glass-input" type="text" placeholder="e.g. Starbucks iced latte" value={formDescription} onChange={(event) => setFormDescription(event.target.value)} />
              </label>
              {formError && <p className="report-error" role="alert">{formError}</p>}
            </div>

            <footer className="expense-dialog-actions">
              <button type="button" onClick={closeExpenseModal} disabled={isSubmitting} className="secondary-button">Cancel</button>
              <button type="submit" disabled={isSubmitting || !currentFormCategory} className="primary-button">
                {isSubmitting ? 'Saving…' : editingTransaction ? 'Save changes' : 'Save expense'}
              </button>
            </footer>
          </form>
        </dialog>
      )}
    </div>
  );
};
