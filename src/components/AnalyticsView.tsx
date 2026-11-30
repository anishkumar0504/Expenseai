import React, { useState, useEffect } from 'react';
import { AnalyticsSummary } from '../types.js';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  ReferenceLine,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { TrendingUp, Calendar, Tag, AlertCircle, RefreshCw } from 'lucide-react';
import { completedMonthsBounds, completedWeeksBounds, isReportDate, localDateKey, monthBounds } from '../lib/reportDates.js';
import { apiFetch } from '../lib/api.js';

interface AnalyticsViewProps {
  token: string;
}

const comparisons = {
  'weeks-4': { count: 4, groupBy: 'week' },
  'weeks-8': { count: 8, groupBy: 'week' },
  'weeks-12': { count: 12, groupBy: 'week' },
  'months-3': { count: 3, groupBy: 'month' },
  'last-5': { count: 5, groupBy: 'month' },
  'months-6': { count: 6, groupBy: 'month' },
  'last-12': { count: 12, groupBy: 'month' },
} as const;

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ token }) => {
  const today = localDateKey(new Date());
  const previousMonth = new Date();
  previousMonth.setDate(0);
  const lastMonth = localDateKey(previousMonth).slice(0, 7);
  const [mode, setMode] = useState('monthly');
  const [query, setQuery] = useState('range=monthly');
  const [month, setMonth] = useState(lastMonth);
  const [startDate, setStartDate] = useState(`${today.slice(0, 7)}-01`);
  const [endDate, setEndDate] = useState(today);
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [reportDates, setReportDates] = useState<{ startDate: string; endDate: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const res = await apiFetch(`/api/analytics?${query}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Analytics request failed');
        const report = await res.json();
        if (!controller.signal.aborted) setData(report);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    };
    void load();
    return () => controller.abort();
  }, [query, retry, token]);

  const loadReport = (nextQuery: string, dates: typeof reportDates = null) => {
    if (query === nextQuery && !error) return;
    setData(null);
    setError(false);
    setReportDates(dates);
    setQuery(nextQuery);
    setRetry((value) => value + 1);
  };

  const loadDates = (dates: NonNullable<typeof reportDates>, groupBy?: 'week' | 'month') => {
    const params = new URLSearchParams({ range: 'custom', ...dates });
    if (groupBy) params.set('groupBy', groupBy);
    loadReport(params.toString(), dates);
  };

  const changeMode = (value: string) => {
    setMode(value);
    const preset = comparisons[value as keyof typeof comparisons];
    if (preset) {
      const bounds = preset.groupBy === 'week' ? completedWeeksBounds : completedMonthsBounds;
      loadDates(bounds(new Date(), preset.count), preset.groupBy);
    } else if (value === 'last-month') {
      const bounds = monthBounds(lastMonth);
      if (bounds) loadDates(bounds);
    } else if (value !== 'month' && value !== 'custom') {
      loadReport(`range=${value}`);
    }
  };

  const validDates = isReportDate(startDate) && isReportDate(endDate) && startDate <= endDate;
  const dateLabel = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });
  const comparisonUnit = new URLSearchParams(query).get('groupBy');
  const isComparison = Boolean(comparisonUnit);
  const isMonthly = comparisonUnit === 'month';
  const intervalLabel = isMonthly ? 'Monthly' : 'Weekly';
  const comparisonAverage = data?.trendData.length ? data.totalSpend / data.trendData.length : 0;
  const monthlyAverage = isMonthly ? comparisonAverage : data?.avgPerMonth ?? 0;
  const formatMoney = (amount: number) =>
    amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
  const pieColors = ['#C8FF00', '#F5F3EF', '#91AEDC', '#D59A79', '#B19CD9', '#74BCB1', '#ADA894', '#DE9BAE'];

  return (
    <div className="space-y-6 w-full animate-fade-in">
      <section className="report-controls" aria-label="Reporting period">
        <label className="field-label">
          <span>Reporting period</span>
          <select className="glass-input expense-select" value={mode} onChange={(event) => changeMode(event.target.value)}>
            <option value="weekly">This week</option>
            <option value="monthly">This month</option>
            <option value="last-month">Last month</option>
            <optgroup label="Compare complete weeks">
              <option value="weeks-4">Last 4 weeks</option>
              <option value="weeks-8">Last 8 weeks</option>
              <option value="weeks-12">Last 12 weeks</option>
            </optgroup>
            <optgroup label="Compare complete months">
              <option value="months-3">Last 3 months</option>
              <option value="last-5">Last 5 months</option>
              <option value="months-6">Last 6 months</option>
              <option value="last-12">Last 12 months</option>
            </optgroup>
            <option value="month">Choose a month</option>
            <option value="yearly">This year</option>
            <option value="custom">Custom range</option>
          </select>
        </label>
        {mode === 'month' && (
          <form className="report-fields" onSubmit={(event) => {
            event.preventDefault();
            const bounds = monthBounds(month);
            if (bounds) loadDates(bounds);
          }}>
            <label className="field-label">
              <span>Month</span>
              <input className="glass-input" type="month" value={month} onChange={(event) => setMonth(event.target.value)} required />
            </label>
            <button className="primary-button" disabled={!monthBounds(month)}>Apply month</button>
          </form>
        )}
        {mode === 'custom' && (
          <form className="report-fields" onSubmit={(event) => {
            event.preventDefault();
            if (validDates) loadDates({ startDate, endDate });
          }}>
            <label className="field-label">
              <span>Start date</span>
              <input className="glass-input" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
            </label>
            <label className="field-label">
              <span>End date</span>
              <input className="glass-input" type="date" min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} required />
            </label>
            <button className="primary-button" disabled={!validDates}>Apply range</button>
            {startDate > endDate && <p className="report-error" role="alert">End date must be on or after the start date.</p>}
          </form>
        )}
        <p className="report-period" aria-live="polite">
          {reportDates
            ? dateLabel.formatRange(new Date(reportDates.startDate), new Date(reportDates.endDate))
            : { 'range=weekly': 'This week to date', 'range=monthly': 'This month to date', 'range=yearly': 'This year to date' }[query]}
        </p>
      </section>

      {error ? (
        <div className="glass-card p-8 text-center" role="alert">
          <AlertCircle className="mx-auto mb-3 size-6" />
          <p className="mb-4 text-sm">Couldn’t load this spending report.</p>
          <button className="primary-button" onClick={() => loadReport(query, reportDates)}>Try again</button>
        </div>
      ) : !data ? (
        <div className="glass-card p-12 text-center text-gray-400" role="status">
          <RefreshCw className="mx-auto mb-3 size-6 animate-spin" />
          <p className="text-sm">Loading spending report…</p>
        </div>
      ) : (
        <>
          {/* Summary Stat Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[var(--surface)] border border-white/10 rounded-2xl p-5 shadow-none flex flex-col justify-between">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Total spending
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
                ₹{data.totalSpend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </h3>
              <p className="text-[10px] text-gray-500 mt-1.5">{data.daysElapsed} days in report</p>
            </div>

            <div className="bg-[var(--surface)] border border-white/10 rounded-2xl p-5 shadow-none flex flex-col justify-between">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Avg / Day
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
                ₹{data.avgPerDay.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </h3>
              <p className="text-[10px] text-gray-500 mt-1.5">Total / {data.daysElapsed} days</p>
            </div>

            <div className="bg-[var(--surface)] border border-white/10 rounded-2xl p-5 shadow-none flex flex-col justify-between">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Avg / Week
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
                {formatMoney(comparisonUnit === 'week' ? comparisonAverage : data.avgPerWeek)}
              </h3>
              <p className="text-[10px] text-gray-500 mt-1.5">{comparisonUnit === 'week' ? data.trendData.length + ' complete weeks' : 'Computed over selected timeframe'}</p>
            </div>

            <div className="bg-[var(--surface)] border border-white/10 rounded-2xl p-5 shadow-none flex flex-col justify-between">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block">
                Avg / Month
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
                {formatMoney(monthlyAverage)}
              </h3>
              <p className="text-[10px] text-gray-500 mt-1.5">{isMonthly ? data.trendData.length + ' complete months' : 'Based on the selected period'}</p>
            </div>
          </div>

          {/* Charts Row 1: Donut Category Chart & Line Trend Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Donut Chart */}
            <div className="bg-[var(--surface)] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-none flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Tag className="w-4 h-4 text-white" /> Spend by Category
                </h3>
              </div>

              {data.categoryBreakdown.length > 0 ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 my-auto">
                  <div className="w-full sm:w-1/2 h-56 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.categoryBreakdown}
                          isAnimationActive={false}
                          dataKey="amount"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {data.categoryBreakdown.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={pieColors[index % pieColors.length]}
                              stroke="rgba(0,0,0,0.5)"
                              strokeWidth={1}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#181818',
                            borderColor: 'rgba(255, 255, 255, 0.15)',
                            borderRadius: '12px',
                            color: '#ffffff',
                            fontSize: '12px',
                            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                          }}
                          formatter={(val: any) => [`₹${Number(val).toFixed(2)}`, 'Amount']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="w-full sm:w-1/2 space-y-2.5 max-h-56 overflow-y-auto pr-1 no-scrollbar">
                    {data.categoryBreakdown.map((item, index) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-xs p-2 rounded-xl bg-[var(--raised)] border border-white/5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: pieColors[index % pieColors.length] }}
                          />
                          <span className="text-gray-300 font-medium truncate">{item.name}</span>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <span className="font-bold text-white">₹{item.amount.toFixed(2)}</span>
                          <span className="text-[10px] text-gray-400 ml-1.5">({item.percentage}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center text-xs text-gray-500">No transaction data in this timeframe</div>
              )}
            </div>

            {/* Spend Trend Line Chart */}
            <div className={`glass-card min-w-0 p-5 sm:p-6 ${isComparison ? 'order-first lg:col-span-2' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-white" />
                  {isComparison ? intervalLabel + ' spending' : 'Spend trend (' + data.trendGranularity + ')'}
                </h3>
                {isComparison && <span className="inline-flex items-center gap-2 text-xs text-[var(--ink)]"><span className="w-5 border-t-2 border-dashed border-current" aria-hidden="true" /> {intervalLabel} average {formatMoney(comparisonAverage)}</span>}
              </div>

              <div className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data.trendData} margin={{ top: 10, right: 10, left: 2, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.08)" />
                    <XAxis dataKey="period" minTickGap={10} stroke="#aaa8a4" fontSize={11} tickLine={false} />
                    <YAxis stroke="#aaa8a4" width={52} fontSize={11} tickLine={false} tickFormatter={(v) => `₹${Number(v).toLocaleString('en-IN', { notation: 'compact' })}`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#181818',
                        borderColor: 'rgba(255, 255, 255, 0.15)',
                        borderRadius: '12px',
                        color: '#ffffff',
                        fontSize: '12px',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                      }}
                      formatter={(val: any) => [`₹${Number(val).toFixed(2)}`, 'Spent']}
                    />
                    {isComparison ? (
                      <>
                        <Bar dataKey="amount" fill="#C8FF00" maxBarSize={48} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                        <ReferenceLine y={comparisonAverage} stroke="#F5F3EF" strokeWidth={2} strokeDasharray="5 4" />
                      </>
                    ) : (
                      <Line
                        isAnimationActive={false}
                        type="monotone"
                        dataKey="amount"
                        stroke="#C8FF00"
                        strokeWidth={2.5}
                        dot={data.trendData.length <= 14 ? { fill: '#C8FF00', stroke: '#050606', strokeWidth: 1, r: 4 } : false}
                        activeDot={{ fill: '#C8FF00', r: 6 }}
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              {isComparison && (
                <details className="mt-4 border-t border-[var(--line)] pt-3 text-sm">
                  <summary className="cursor-pointer text-[var(--muted)] hover:text-[var(--ink)]">View {isMonthly ? 'monthly' : 'weekly'} totals</summary>
                  <table className="mt-3 w-full tabular-nums">
                    <thead className="text-[var(--muted)]">
                      <tr>
                        <th scope="col" className="py-1 text-left font-medium">{isMonthly ? 'Month' : 'Week'}</th>
                        <th scope="col" className="py-1 text-right font-medium">Spending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.trendData.map(({ period, amount }) => (
                        <tr key={period} className="border-t border-[var(--line)]">
                          <th scope="row" className="py-2 text-left font-normal">{period}</th>
                          <td className="py-2 text-right">{formatMoney(amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              )}
            </div>
          </div>

          {/* Charts Row 2: Payment Mode Bar Chart & Top Tags */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Mode Bar Chart */}
            <div className="bg-[var(--surface)] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-none flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-white" /> Payment Mode Breakdown
                </h3>
              </div>

              <div className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.paymentModeBreakdown} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.08)" />
                    <XAxis dataKey="mode" tickFormatter={(mode) => String(mode).replaceAll('_', ' ')} stroke="#aebec1" fontSize={11} tickLine={false} />
                    <YAxis stroke="#888888" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#181818',
                        borderColor: 'rgba(255, 255, 255, 0.15)',
                        borderRadius: '12px',
                        color: '#ffffff',
                        fontSize: '12px',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                      }}
                      formatter={(val: any) => [`₹${Number(val).toFixed(2)}`, 'Total Amount']}
                    />
                    <Bar isAnimationActive={false} dataKey="amount" fill="#C8FF00" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Tags List */}
            <div className="bg-[var(--surface)] border border-white/10 rounded-2xl p-5 sm:p-6 shadow-none flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Tag className="w-4 h-4 text-white" /> Top Tags by Spend
                </h3>
              </div>

              {data.topTags.length > 0 ? (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 no-scrollbar my-auto">
                  {data.topTags.map((tagItem) => (
                    <div
                      key={tagItem.tag}
                      className="flex items-center justify-between p-3 rounded-xl bg-[var(--raised)] border border-white/10 text-xs hover:border-white/20 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white bg-white/10 px-2 py-0.5 rounded-md border border-white/10">
                          #{tagItem.tag}
                        </span>
                        <span className="text-[11px] text-gray-400">({tagItem.count} transactions)</span>
                      </div>
                      <span className="font-extrabold text-white">₹{tagItem.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center text-xs text-gray-500">No tagged expenses found</div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
