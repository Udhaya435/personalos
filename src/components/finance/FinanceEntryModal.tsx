import { useEffect, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, SelectNative, Textarea } from '@/components/ui/primitives';
import { useFinanceCategories, useFinanceMutations } from '@/hooks/useFinance';
import {
  PAYMENT_METHOD_LABELS,
  type FinanceTransaction,
  type FinanceType,
  type PaymentMethod,
} from '@/types/finance';

export function FinanceEntryModal({
  open,
  onOpenChange,
  editing,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: FinanceTransaction | null;
  defaultDate?: string;
}) {
  const { data: categories } = useFinanceCategories();
  const mutations = useFinanceMutations();

  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const nowTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const [type, setType] = useState<FinanceType>('EXPENSE');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState(nowTime());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setType(editing.type);
      setTitle(editing.title);
      setAmount(String(editing.amount));
      setCategoryId(editing.categoryId ?? '');
      setPaymentMethod(editing.paymentMethod);
      setDate(editing.date.slice(0, 10));
      setTime(editing.time ?? '');
      setNotes(editing.notes ?? '');
    } else {
      setType('EXPENSE');
      setTitle('');
      setAmount('');
      setCategoryId('');
      setPaymentMethod('UPI');
      setDate(defaultDate || todayStr());
      setTime(nowTime());
      setNotes('');
    }
  }, [open, editing, defaultDate]);

  const filteredCategories = (categories ?? []).filter((c) => c.type === type);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) return;

    const payload = {
      title: title.trim(),
      amount: numericAmount,
      type,
      categoryId: categoryId || null,
      paymentMethod,
      date,
      time: time || null,
      notes: notes.trim() || null,
    };

    if (editing) {
      await mutations.updateTx.mutateAsync({ id: editing.id, ...payload });
    } else {
      await mutations.createTx.mutateAsync(payload);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={editing ? 'Edit Entry' : 'New Finance Entry'}
        description="Log daily income or expense in INR (₹)."
        className="max-w-[480px]"
      >
        <form onSubmit={handleSubmit} className="space-y-3 p-4">
          {/* Type Switch */}
          <div className="inline-flex w-full rounded-md border border-border-strong bg-elevated p-0.5">
            {(['EXPENSE', 'INCOME'] as FinanceType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  setCategoryId('');
                }}
                className={`flex-1 rounded-[4px] py-1 text-[12px] font-medium transition-colors ${
                  type === t
                    ? t === 'INCOME'
                      ? 'bg-semantic-emerald/15 text-semantic-emerald'
                      : 'bg-semantic-red/15 text-semantic-red'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {t === 'EXPENSE' ? 'Expense' : 'Income'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === 'INCOME' ? 'Freelance milestone' : 'Swiggy lunch'}
                required
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Amount (₹)
              </label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="240"
                className="font-mono tabular-nums"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Category
              </label>
              <SelectNative value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Uncategorized</option>
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectNative>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Payment Method
              </label>
              <SelectNative
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </SelectNative>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Date
              </label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="font-mono text-[12px]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Time (optional)
              </label>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="font-mono text-[12px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Notes
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note or merchant detail..."
              className="min-h-[60px]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={mutations.createTx.isPending || mutations.updateTx.isPending}
            >
              {editing ? 'Save Changes' : 'Add Entry'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
