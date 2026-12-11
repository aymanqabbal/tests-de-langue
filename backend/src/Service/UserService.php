<?php

declare(strict_types=1);

namespace App\Service;

use App\Document\User;
use App\Dto\Request\RegisterRequest;
use App\Dto\Request\UpdateProfileRequest;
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

    /**
     * Changes the name and/or the email of a user. Tokens identify users by
     * their id, so the ones already issued stay valid after an email change.
     *
     * @throws EmailAlreadyUsedException
     */
    public function updateProfile(User $user, UpdateProfileRequest $request): User
    {
        $now = $this->clock->now();

        if (null !== $request->email && $request->email !== $user->getEmail()) {
            // The email differs from the user's own one: any account found is another one
            if (null !== $this->users->findOneByEmail($request->email)) {
                throw new EmailAlreadyUsedException();
            }

            $user->changeEmail($request->email, $now);
        }

        if (null !== $request->name) {
            $user->rename($request->name, $now);
        }

        try {
            $this->users->save($user);
        } catch (\Throwable $exception) {
            if (!MongoErrors::isDuplicateKey($exception)) {
                throw $exception;
            }

            // Another account took this email between our check and the update:
            // drop the unsaved changes and report the conflict
            $this->users->getDocumentManager()->refresh($user);

            throw new EmailAlreadyUsedException($exception);
        }

        return $user;
    }
}
