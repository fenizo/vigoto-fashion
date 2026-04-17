import { useApp } from '../context/AppContext';

const icons: Record<string, string> = {
  success: 'check_circle',
  error: 'error',
  info: 'info',
};

const colors: Record<string, string> = {
  success: 'bg-emerald-600',
  error: 'bg-red-600',
  info: 'bg-blue-600',
};

export default function Toast() {
  const { toasts } = useApp();

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 items-center pointer-events-none w-[90vw] max-w-sm">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`${colors[t.type]} text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium animate-fade-in w-full`}
        >
          <span className="material-symbols-outlined text-xl">{icons[t.type]}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
