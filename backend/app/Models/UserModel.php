<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table            = 'users';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    protected $useTimestamps    = true;
    protected $createdField     = 'created_at';
    protected $updatedField     = 'updated_at';
    protected $allowedFields    = [
        'name',
        'email',
        'password',
        'role',
        'is_active',
    ];

    public function findByEmail(string $email): ?array
    {
        return $this->where('email', strtolower(trim($email)))->first();
    }

    public function listAllSafe(): array
    {
        return $this->select('id, name, email, role, is_active, created_at, updated_at')
            ->orderBy('id', 'DESC')
            ->findAll();
    }
}
