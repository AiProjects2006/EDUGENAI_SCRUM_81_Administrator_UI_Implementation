import "./Pagination.css";
import { ChevronLeft, ChevronRight } from "lucide-react";

function Pagination({
    currentPage = 1,
    totalPages = 1,
    totalItems = 0,
    pageSize = 8,
    onPageChange
}) {
    if (totalItems === 0) {
        return null;
    }

    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalItems);
    const pageNumbers = Array.from({ length: totalPages }, (_, idx) => idx + 1);

    return (
        <div className="pagination">
            <span className="pagination-summary">
                Showing {startItem}–{endItem} of {totalItems} user{totalItems === 1 ? "" : "s"}
            </span>

            <div className="pagination-controls">
                <button
                    type="button"
                    className="page-btn"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange?.(currentPage - 1)}
                >
                    <ChevronLeft size={17} />
                    Previous
                </button>

                <div className="page-numbers">
                    {pageNumbers.map((page) => (
                        <button
                            key={page}
                            type="button"
                            className={`page-number ${page === currentPage ? "active" : ""}`}
                            onClick={() => onPageChange?.(page)}
                        >
                            {page}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    className="page-btn"
                    disabled={currentPage >= totalPages}
                    onClick={() => onPageChange?.(currentPage + 1)}
                >
                    Next
                    <ChevronRight size={17} />
                </button>
            </div>
        </div>
    );
}

export default Pagination;
