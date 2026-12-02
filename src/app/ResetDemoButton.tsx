import { useStore } from '../data';
import { Button } from '../ui';

export function ResetDemoButton() {
  const store = useStore();
  const reset = () => {
    if (window.confirm('Reset demo data? All changes made in this browser will be lost.')) {
      store.reset();
    }
  };
  return (
    <Button variant="secondary" onClick={reset}>
      Reset demo data
    </Button>
  );
}
