import { SHELL_WIDTH } from './shellClasses';

/** `width` sets the side spacing, for frames that run the full width of the screen. */
export function SafetyNotice({ width = SHELL_WIDTH }: { width?: string }) {
  return (
    <aside
      className="border-b border-warning-foreground/20 bg-warning py-1.5 text-sm text-warning-foreground"
      aria-label="Safety notice"
    >
      <div className={width}>
        <strong>Vitalyn is not a medical device</strong> and gives no medical advice. It cannot
        contact emergency services. In an emergency, call 911.
      </div>
    </aside>
  );
}
