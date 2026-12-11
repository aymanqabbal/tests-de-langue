import { Alert } from "./alert";
import { Button } from "./button";

/** A failed load, with a button to try again */
export function RetryAlert({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        <Button variant="outline" onClick={onRetry}>
          Réessayer
        </Button>
      </div>
    </Alert>
  );
}
