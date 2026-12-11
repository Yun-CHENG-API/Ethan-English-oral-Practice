import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): State {
    let message = "云端同步暂时遇到问题，请刷新重试。";
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        if (/permission/i.test(parsed.error)) {
          message = "权限校验未通过，请确认已使用验证后的账号登录或确认邀请码是否正确。";
        } else {
          message = `数据操作受限：${parsed.error}`;
        }
      }
    } catch {
      if (error.message) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("FirebaseErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="w-full max-w-[380px] bg-surface-lowest rounded-xl border border-outline-variant p-5 shadow-md space-y-3 text-center">
            <span
              className="material-symbols-outlined text-[36px] text-error inline-block"
              aria-hidden="true"
            >
              cloud_off
            </span>
            <h2 className="font-headline text-[18px] font-bold text-on-surface">
              云端数据连接异常
            </h2>
            <p className="text-[13px] text-on-surface-variant leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="w-full min-h-[44px] rounded-full bg-primary text-on-primary font-headline text-[14px] font-bold cursor-pointer active:scale-[0.98] stitch-transition"
            >
              返回继续学习
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
