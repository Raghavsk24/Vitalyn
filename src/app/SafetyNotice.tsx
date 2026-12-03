import { SHELL_WIDTH } from './shellClasses';

export function SafetyNotice() {
  return (
    <aside
      className="border-b border-warning-foreground/40 bg-warning py-2 text-warning-foreground"
      aria-label="Safety notice"
    >
      <div className={SHELL_WIDTH}>
        <strong>Vitalyn is not a medical device</strong> and gives no medical advice. It cannot
        contact emergency services. In an emergency, call 911.
      </div>
    </aside>
  );
}
