<?php

namespace App\Libraries;

/**
 * Holds the authenticated user for the current request lifecycle.
 */
class AuthContext
{
    private static ?array $user = null;

    public static function setUser(?array $user): void
    {
        self::$user = $user;
    }

    public static function user(): ?array
    {
        return self::$user;
    }

    public static function id(): int
    {
        return (int) (self::$user['id'] ?? 0);
    }

    public static function isAdmin(): bool
    {
        return (self::$user['role'] ?? '') === 'admin';
    }
}
