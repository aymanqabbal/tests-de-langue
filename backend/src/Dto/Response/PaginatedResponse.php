<?php

declare(strict_types=1);

namespace App\Dto\Response;

/**
 * One page of a list. A page past the last one is not an error: it has no
 * items, and "pagination" tells the client where the last page is.
 *
 * @template T of object
 */
final readonly class PaginatedResponse
{
    /**
     * @param list<T> $items
     */
    public function __construct(
        public array $items,
        public Pagination $pagination,
    ) {
    }
}
