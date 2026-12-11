import { useState } from "react";
import { usePWAInstall } from "../hooks/usePWAInstall";

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="安装星语岛到手机主屏幕"
        className="liquid-glass-pill inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-full text-primary font-headline text-[11.5px] font-semibold whitespace-nowrap shrink-0 active:scale-95 stitch-transition cursor-pointer"
      >
        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
          download
        </span>
        <span>装到桌面</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="在 iPhone 上添加到主屏幕"
          className="liquid-glass-pill inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-full text-primary font-headline text-[11.5px] font-semibold whitespace-nowrap shrink-0 active:scale-95 stitch-transition cursor-pointer"
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            ios_share
          </span>
          <span>装到桌面</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-5">
            <div className="liquid-glass-card w-full max-w-[340px] rounded-3xl p-5 space-y-3.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-headline text-[16px] font-bold text-on-surface">
                  添加到 iPhone 主屏幕
                </h3>
                <button
                  type="button"
                  aria-label="关闭提示"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 rounded-full bg-surface-low inline-flex items-center justify-center text-on-surface-variant cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              <ol className="text-[13px] text-on-surface-variant space-y-2 leading-relaxed list-decimal list-inside">
                <li>
                  点击 Safari 浏览器底部的 <strong className="text-on-surface">分享图标</strong>
                </li>
                <li>
                  向上滑动菜单，选择 <strong className="text-on-surface">添加到主屏幕</strong>
                </li>
                <li>
                  点击右上角 <strong className="text-on-surface">添加</strong>，即可像原生 App 一样全屏打开星语岛
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-primary text-on-primary font-headline text-[13px] font-bold cursor-pointer active:scale-[0.98] stitch-transition"
              >
                我知道了
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
