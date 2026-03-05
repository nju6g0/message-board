"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  const handlePageClick = (page: number) => {
    console.log("Pagination clicked:", page);
    onPageChange(page);
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];

    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage, "...", totalPages);
      }
    }

    return pages;
  };

  return (
    <div className="flex items-center justify-center gap-2">
      {/* Previous Button */}
      <button
        onClick={() => handlePageClick(currentPage - 1)}
        disabled={currentPage === 1}
        className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center transition-colors",
          currentPage === 1
            ? "text-text-secondary/50 cursor-not-allowed"
            : "text-text-secondary hover:bg-page-bg",
        )}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Page Numbers */}
      {getPageNumbers().map((page, index) => (
        <button
          key={index}
          onClick={() => typeof page === "number" && handlePageClick(page)}
          disabled={typeof page !== "number"}
          className={cn(
            "w-10 h-10 rounded-lg flex items-center justify-center text-body font-medium transition-colors",
            typeof page !== "number"
              ? "cursor-default text-text-secondary"
              : page === currentPage
                ? "bg-primary-green text-white"
                : "text-text-secondary hover:bg-page-bg",
          )}
        >
          {page}
        </button>
      ))}

      {/* Next Button */}
      <button
        onClick={() => handlePageClick(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center transition-colors",
          currentPage === totalPages
            ? "text-text-secondary/50 cursor-not-allowed"
            : "text-text-secondary hover:bg-page-bg",
        )}
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
