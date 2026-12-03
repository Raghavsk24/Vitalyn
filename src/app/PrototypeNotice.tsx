import { SHELL_WIDTH } from './shellClasses';

export function PrototypeNotice() {
  return (
    <aside
      className="border-b border-warning-foreground/40 bg-warning py-2 text-warning-foreground"
      aria-label="Prototype notice"
    >
      <div className={SHELL_WIDTH}>
        <strong>Prototype with made-up data.</strong> Not a medical device and gives no medical
        advice. It cannot contact emergency services. In an emergency, call 911.
      </div>
    </aside>
  );
}
