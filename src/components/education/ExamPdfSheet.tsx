import { useState } from 'react';
import { Printer, X, FileCheck2 } from 'lucide-react';
import type { ExamItem, ExamQuestion } from '../../types';

const PERSIAN_LETTERS = ['الف', 'ب', 'ج', 'د', 'هـ', 'و'];

export function ExamPdfSheet({
  exam,
  questions,
  teacherName,
  onClose,
}: {
  exam: ExamItem;
  questions: ExamQuestion[];
  teacherName: string;
  onClose: () => void;
}) {
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const totalPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Top Action Bar (hidden during print/PDF export) */}
        <div className="no-print surface-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <FileCheck2 className="w-5 h-5 role-text shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                پیش‌نمایش برگه امتحانی و خروجی PDF
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                در پنجره چاپ، گزینه «Save as PDF» را انتخاب کنید تا فایل PDF تمیز A4 ذخیره شود.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none px-2">
              <input
                type="checkbox"
                checked={includeAnswerKey}
                onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                className="rounded"
              />
              <span>پاسخنامه تشریحی در صفحه جدا</span>
            </label>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold role-btn-primary rounded-xl cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ / دانلود PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پیش‌نمایش PDF"
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <div className="print-exam-sheet bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-xl p-8 sm:p-12 space-y-8">
          {/* Formal Persian Exam Header */}
          <header className="border-2 border-slate-900 rounded-xl p-5 space-y-4">
            <div className="text-center space-y-1">
              <div className="text-xs font-medium text-slate-600">به‌نام خدا</div>
              <h1 className="text-xl font-extrabold text-slate-900">{exam.title}</h1>
              <div className="text-xs text-slate-600">
                درس ریاضی · {exam.grade_level || 'متوسطه اول'} · مبحث: {exam.topic}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-300 text-xs">
              <div>
                <span className="text-slate-500">نام و نام خانوادگی: </span>
                <span className="inline-block border-b border-dotted border-slate-500 w-24" />
              </div>
              <div>
                <span className="text-slate-500">دبیر: </span>
                <strong className="text-slate-900">{teacherName}</strong>
              </div>
              <div>
                <span className="text-slate-500">مدت آزمون: </span>
                <strong className="text-slate-900">{exam.duration_minutes} دقیقه</strong>
              </div>
              <div>
                <span className="text-slate-500">بارم کل: </span>
                <strong className="text-slate-900 math-ltr">{totalPoints} نمره</strong>
              </div>
            </div>
          </header>

          {/* Questions */}
          {questions.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-10">
              هنوز سؤالی به این آزمون اضافه نشده است.
            </p>
          ) : (
            <ol className="space-y-6">
              {questions.map((q, idx) => (
                <li key={q.id} className="pb-5 border-b border-slate-200 last:border-b-0 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="text-sm font-semibold text-slate-900 leading-8">
                      <span className="inline-block ml-1.5 font-extrabold">{idx + 1}.</span>
                      {q.prompt}
                    </div>
                    <span className="shrink-0 text-xs font-bold border border-slate-300 rounded-lg px-2.5 py-0.5 math-ltr">
                      {q.points} نمره
                    </span>
                  </div>

                  {q.question_type === 'mcq' && q.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-5 text-sm">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full border border-slate-400 text-[11px] flex items-center justify-center shrink-0">
                            {PERSIAN_LETTERS[optIdx] || optIdx + 1}
                          </span>
                          <span>{opt}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {q.question_type === 'numeric' && (
                    <div className="pr-5 pt-2 text-xs text-slate-600">
                      پاسخ نهایی: ....................................................
                    </div>
                  )}

                  {q.question_type === 'descriptive' && (
                    <div className="pr-5 pt-2 space-y-5">
                      <div className="border-b border-dotted border-slate-300 h-4" />
                      <div className="border-b border-dotted border-slate-300 h-4" />
                      <div className="border-b border-dotted border-slate-300 h-4" />
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}

          {/* Optional Separate Answer Key Page */}
          {includeAnswerKey && questions.length > 0 && (
            <section className="print-page-break pt-8 border-t-2 border-dashed border-slate-300 space-y-4">
              <div className="text-center pb-3 border-b border-slate-300">
                <h2 className="text-base font-extrabold text-slate-900">
                  پاسخنامه تشریحی و کلید آزمون — {exam.title}
                </h2>
              </div>
              <ol className="space-y-4 text-xs sm:text-sm">
                {questions.map((q, idx) => (
                  <li key={q.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-900">
                      سؤال {idx + 1} ({q.points} نمره) — پاسخ صحیح:{' '}
                      <span className="text-emerald-700">{q.correct_answer || 'تشریحی'}</span>
                    </div>
                    {q.solution_explanation && (
                      <p className="text-slate-700 leading-7">{q.solution_explanation}</p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
