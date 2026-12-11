<?php

declare(strict_types=1);

namespace App\Security;

use App\Document\User;

/**
 * Loads users from the "sub" claim of their JWT, which holds the user id.
 */
final class IdUserProvider extends AbstractUserProvider
{
    public function loadUserByIdentifier(string $identifier): User
    {
        // Not an ObjectId: no need to query (and the driver would reject it)
        if (1 !== preg_match('/^[0-9a-f]{24}$/', $identifier)) {
            throw $this->userNotFound($identifier);
        }

        return $this->users->find($identifier) ?? throw $this->userNotFound($identifier);
    }
}
