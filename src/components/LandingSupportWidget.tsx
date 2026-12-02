import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface ChatItem {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

const QUICK_PROMPTS = [
  'آزمون تعیین سطح چطور کار می‌کند؟',
  'دبیران چطور آزمون PDF می‌سازند؟',
  'بانک سؤال محرمانه چیست؟',
  'آزمون‌ساز دانش‌آموز چه امکاناتی دارد؟',
];

export function LandingSupportWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'سلام! پشتیبان هوشمند «برهان» هستم. هر سؤالی درباره ریاضی هفتم تا نهم، آزمون‌ساز، تعیین سطح یا پنل دبیر دارید بپرسید.',
    },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendQuestion = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    const userMsg: ChatItem = { id: `u-${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/public-support', {
        method: 'POST',
        body: { message: clean },
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: res.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? err.message
              : 'پاسخ‌گویی موقتاً با اختلال مواجه شد. لطفاً لحظه‌ای دیگر تلاش کنید.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 left-5 z-40 no-print">
      {open ? (
        <div
          role="dialog"
          aria-label="پشتیبانی هوشمند برهان"
          className="w-[340px] sm:w-[375px] max-w-[calc(100vw-2.5rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Solid vibrant header */}
          <div className="px-4 py-3.5 bg-gradient-to-l from-blue-600 to-teal-600 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight truncate">پشتیبانی هوشمند برهان</div>
                <div className="text-[11px] text-blue-50/90 truncate">پاسخ‌گویی فوری متوسطه اول</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن پنجره پشتیبانی"
              className="p-1.5 rounded-lg hover:bg-white/20 text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="p-3.5 space-y-2.5 h-72 overflow-y-auto bg-slate-50 dark:bg-slate-950/60"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[86%] px-3.5 py-2.5 rounded-2xl text-xs leading-6 whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-end">
                <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                  در حال نوشتن پاسخ...
                </div>
              </div>
            )}
          </div>

          {/* Quick suggestion chips */}
          <div className="px-3 py-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={loading}
                onClick={() => sendQuestion(qp)}
                className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              aria-label="پرسش از پشتیبان هوشمند برهان"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={400}
              placeholder="سؤال خود را بنویسید..."
              className="flex-1 px-3 py-2 text-xs bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-slate-900"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="ارسال پیام پشتیبانی"
              className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="باز کردن پشتیبانی هوشمند برهان"
          className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-l from-blue-600 to-teal-600 hover:brightness-105 text-white font-bold text-xs sm:text-sm shadow-xl shadow-blue-600/30 cursor-pointer transition-all hover:-translate-y-0.5"
        >
          <MessageCircle className="w-5 h-5" />
          <span>پشتیبانی هوشمند</span>
        </button>
      )}
    </div>
  );
}
