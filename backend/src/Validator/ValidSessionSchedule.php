<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Attribute\HasNamedArguments;
use Symfony\Component\Validator\Constraint;

/**
 * The date, time and timezone of a session input describe a real moment, in
 * the future. Each field is expected to be valid on its own already.
 */
#[\Attribute(\Attribute::TARGET_CLASS)]
final class ValidSessionSchedule extends Constraint
{
    // Stable codes clients can rely on (exposed in the 422 violations)
    public const string NONEXISTENT_TIME = 'nonexistent_local_time';
    public const string IN_THE_PAST = 'session_in_the_past';

    public string $nonexistentTimeMessage = 'This time does not exist on that day in this timezone (daylight saving time change).';
    public string $inThePastMessage = 'The session must start in the future.';

    /**
     * @param list<string>|null $groups
     */
    #[HasNamedArguments]
    public function __construct(?array $groups = null, mixed $payload = null)
    {
        parent::__construct(null, $groups, $payload);
    }

    public function getTargets(): string
    {
        return self::CLASS_CONSTRAINT;
    }
}
