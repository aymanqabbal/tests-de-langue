<?php

declare(strict_types=1);

namespace App\Enum;

/**
 * Languages a test session can be about (ISO 639-1 codes).
 */
enum Language: string
{
    case English = 'en';
    case French = 'fr';
    case German = 'de';
    case Spanish = 'es';
    case Italian = 'it';
    case Portuguese = 'pt';
    case Dutch = 'nl';
    case Arabic = 'ar';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
