import { useEffect, useState } from "react";

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 liquid-glass-pill px-3.5 py-1.5 rounded-full text-[12px] font-medium text-warning flex items-center gap-1.5"
    >
      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
        wifi_off
      </span>
      <span>当前离线，已自动切换本地缓存模式</span>
    </div>
  );
}
