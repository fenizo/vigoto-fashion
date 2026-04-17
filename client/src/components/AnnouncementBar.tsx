import { useState, useEffect } from 'react';

export default function AnnouncementBar() {
  const [text, setText] = useState('');
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(d => {
        if (d.ok && d.data.announcement_active === '1' && d.data.announcement) {
          setText(d.data.announcement);
          setVisible(true);
        }
      })
      .catch(() => {});
  }, []);

  if (!visible || dismissed) return null;

  return (
    <div className="bg-primary text-white text-xs sm:text-sm py-2 px-4 text-center relative">
      <span>{text}</span>
      <button onClick={() => setDismissed(true)}
        className="absolute right-3 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100">
        <span className="material-symbols-outlined text-sm">close</span>
      </button>
    </div>
  );
}
