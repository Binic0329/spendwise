export function TransactionStatus({ pending, success }: { pending?: string; success?: string }) {
  const message = pending ?? success;

  return (
    <div role="status" className="motion-form-status">
      {message && (
        <p key={message} className={`feedback motion-reveal flex items-center gap-2 ${success ? "feedback-success" : "bg-canvas text-muted"}`}>
          {success && <span aria-hidden="true" className="motion-success-mark" />}
          {message}
        </p>
      )}
    </div>
  );
}
