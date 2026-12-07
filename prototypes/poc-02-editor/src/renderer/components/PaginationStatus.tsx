import { Files } from 'lucide-react';
export default function PaginationStatus({
  count,
  total,
}: {
  count: number | undefined;
  total: number;
}) {
  return (
    <div className="pagination-status" aria-live="polite">
      <Files size={15} />
      <span>
        {count === undefined
          ? 'Pagination en cours…'
          : `Chapitre : ${count} page(s) · Roman : ${total} page(s)`}
      </span>
    </div>
  );
}
