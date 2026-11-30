import type { Transaction } from '../src/types.js';
import { completedMonthsBounds, isReportDate, localDateKey } from '../src/lib/reportDates.js';

const roundMoney = (amount: number) => Math.round(amount * 100) / 100;

function addAmount(totals: Map<string, number>, key: string, amount: number) {
  totals.set(key, (totals.get(key) ?? 0) + amount);
}

function breakdown(totals: Map<string, number>, limit = totals.size) {
  return [...totals]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, amount]) => ({ name, amount: roundMoney(amount) }));
}

export function buildSpendingContext(transactions: Transaction[], now = new Date()) {
  const today = localDateKey(now);
  const currentMonth = today.slice(0, 7);
  const { startDate, endDate } = completedMonthsBounds(now, 12);
  const buckets = new Map<string, {
    total: number;
    count: number;
    categories: Map<string, number>;
    subcategories: Map<string, number>;
    paymentModes: Map<string, number>;
    tags: Map<string, number>;
  }>();

  for (let offset = 12; offset >= 0; offset--) {
    const month = localDateKey(new Date(now.getFullYear(), now.getMonth() - offset, 1)).slice(0, 7);
    buckets.set(month, {
      total: 0, count: 0, categories: new Map(), subcategories: new Map(),
      paymentModes: new Map(), tags: new Map(),
    });
  }
  for (const transaction of transactions) {
    if (!isReportDate(transaction.date) || transaction.date < startDate || transaction.date > today) continue;
    const bucket = buckets.get(transaction.date.slice(0, 7));
    if (!bucket) continue;
    const category = transaction.categoryName || 'Other';
    bucket.total += transaction.amount;
    bucket.count++;
    addAmount(bucket.categories, category, transaction.amount);
    if (transaction.subcategoryName && transaction.subcategoryName !== 'No specific subcategory') {
      addAmount(bucket.subcategories, `${category} / ${transaction.subcategoryName}`, transaction.amount);
    }
    addAmount(bucket.paymentModes, transaction.paymentMode, transaction.amount);
    const tags = new Set(transaction.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean));
    for (const tag of tags) addAmount(bucket.tags, tag, transaction.amount);
  }

  const monthly = [...buckets].map(([month, bucket]) => ({
    month,
    complete: month !== currentMonth,
    total: roundMoney(bucket.total),
    transactionCount: bucket.count,
    categories: breakdown(bucket.categories),
    topSubcategories: breakdown(bucket.subcategories, 15),
    paymentModes: breakdown(bucket.paymentModes),
    topTags: breakdown(bucket.tags, 10),
  }));
  const completed = monthly.slice(0, -1);
  const totals = completed.map(({ month, total, transactionCount }) => ({ month, total, transactionCount }));
  const period = (count: 5 | 12) => {
    const months = totals.slice(-count);
    const total = roundMoney(months.reduce((sum, month) => sum + month.total, 0));
    return { startMonth: months[0].month, endMonth: months[months.length - 1].month, total, average: roundMoney(total / count), months };
  };

  return {
    coverage: { startDate, endDate: today, completedThrough: endDate },
    last5Months: period(5),
    last12Months: period(12),
    monthly,
  };
}
