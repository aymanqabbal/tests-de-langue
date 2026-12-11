<?php

declare(strict_types=1);

namespace App\Service;

use App\Document\User;
use App\Dto\Request\RegisterRequest;
use App\Exception\EmailAlreadyUsedException;
use App\Repository\MongoErrors;
use App\Repository\UserRepository;
use Psr\Clock\ClockInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class UserService
{
    public function __construct(
        private readonly UserRepository $users,
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly ClockInterface $clock,
    ) {
    }

    /**
     * @throws EmailAlreadyUsedException
     */
    public function register(RegisterRequest $request): User
    {
        if (null !== $this->users->findOneByEmail($request->email)) {
            throw new EmailAlreadyUsedException();
        }

        $now = $this->clock->now();
        $user = new User($request->name, $request->email, $now);
        $user->setPassword($this->passwordHasher->hashPassword($user, $request->password), $now);

        try {
            $this->users->save($user);
        } catch (\Throwable $exception) {
            if (!MongoErrors::isDuplicateKey($exception)) {
                throw $exception;
            }

            // Another registration with the same email won the race between
            // our check above and this insert: the unique index caught it.
            $this->users->getDocumentManager()->detach($user);

            throw new EmailAlreadyUsedException($exception);
        }

        return $user;
    }
}
