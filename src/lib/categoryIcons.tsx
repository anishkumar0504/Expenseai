import React from 'react';
import {
  Utensils,
  Zap,
  Car,
  Film,
  Coffee,
  Sparkles,
  HeartPulse,
  Paperclip,
  Repeat,
  HandCoins,
  Plane,
  Receipt,
  ShoppingBag,
  GraduationCap,
  Grid,
  Wallet,
  CreditCard,
  Building,
  Banknote,
  Smartphone,
  Tag,
} from 'lucide-react';
import { PaymentMode } from '../types.js';

export function renderCategoryIcon(iconName: string, className = 'w-5 h-5') {
  switch (iconName) {
    case 'Utensils':
      return <Utensils className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Film':
      return <Film className={className} />;
    case 'Coffee':
      return <Coffee className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'HeartPulse':
      return <HeartPulse className={className} />;
    case 'Paperclip':
      return <Paperclip className={className} />;
    case 'Repeat':
      return <Repeat className={className} />;
    case 'HandCoins':
      return <HandCoins className={className} />;
    case 'Plane':
      return <Plane className={className} />;
    case 'Receipt':
      return <Receipt className={className} />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Grid':
    default:
      return <Grid className={className} />;
  }
}

export const paymentOptions = [
  { value: 'UPI', label: 'UPI', icon: Smartphone },
  { value: 'CREDIT_CARD', label: 'Credit card', icon: CreditCard },
  { value: 'DEBIT_CARD', label: 'Debit card', icon: CreditCard },
  { value: 'CASH', label: 'Cash', icon: Banknote },
  { value: 'NETBANKING', label: 'Net banking', icon: Building },
] as const;

export function renderPaymentModeBadge(mode: PaymentMode) {
  const option = paymentOptions.find((item) => item.value === mode);
  const Icon = option?.icon ?? Wallet;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--raised)] px-2 py-0.5 text-xs font-medium text-[var(--ink)]">
      <Icon className="size-3.5 text-[var(--accent)]" aria-hidden="true" /> {option?.label ?? mode}
    </span>
  );
}
