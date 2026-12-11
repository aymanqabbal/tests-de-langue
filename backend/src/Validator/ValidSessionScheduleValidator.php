<?php

declare(strict_types=1);

namespace App\Validator;

use App\Dto\Request\TestSessionInput;
use App\Exception\InvalidScheduleException;
use Psr\Clock\ClockInterface;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;
use Symfony\Component\Validator\Exception\UnexpectedTypeException;
use Symfony\Component\Validator\Exception\UnexpectedValueException;

final class ValidSessionScheduleValidator extends ConstraintValidator
{
    public function __construct(
        private readonly ClockInterface $clock,
    ) {
    }

    public function validate(mixed $value, Constraint $constraint): void
    {
        if (!$constraint instanceof ValidSessionSchedule) {
            throw new UnexpectedTypeException($constraint, ValidSessionSchedule::class);
        }
        if (!$value instanceof TestSessionInput) {
            throw new UnexpectedValueException($value, TestSessionInput::class);
        }

        try {
            $schedule = $value->schedule();
        } catch (InvalidScheduleException) {
            // The fields are valid one by one: only a daylight saving gap is left
            $this->context->buildViolation($constraint->nonexistentTimeMessage)
                ->atPath('time')
                ->setCode(ValidSessionSchedule::NONEXISTENT_TIME)
                ->addViolation();

            return;
        }

        if ($schedule->startsAt <= $this->clock->now()) {
            $this->context->buildViolation($constraint->inThePastMessage)
                ->atPath('date')
                ->setCode(ValidSessionSchedule::IN_THE_PAST)
                ->addViolation();
        }
    }
}
