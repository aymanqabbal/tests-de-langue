<?php

declare(strict_types=1);

namespace App\Dto\Response;

final readonly class Pagination
{
    public int $page;
    public int $limit;
    public int $totalItems;
    public int $totalPages;

    public function __construct(int $page, int $limit, int $totalItems)
    {
        $this->page = $page;
        $this->limit = $limit;
        $this->totalItems = $totalItems;
        $this->totalPages = (int) ceil($totalItems / $limit);
    }
}
