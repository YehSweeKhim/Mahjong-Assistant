import { Component, type ReactNode } from 'react';
import { CrashScreen } from './CrashScreen';

interface Props {
  children: ReactNode;
  /** Starts the app afresh (a page reload in the app, a spy in tests) */
  onReload?: () => void;
}

/** Catches a crash anywhere below it. Without this React takes the whole page down and leaves it blank. */
export class ErrorBoundary extends Component<Props, { crashed: boolean }> {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return <CrashScreen onReload={this.props.onReload ?? (() => window.location.reload())} />;
  }
}
