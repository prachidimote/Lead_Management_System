<?php

namespace App\Models;

use CodeIgniter\Model;

class LeadStatusModel extends Model
{
    protected $table         = 'lead_statuses';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
    protected $allowedFields = [
        'name',
        'is_active',
    ];

    public function getActiveList(): array
    {
        return $this->where('is_active', 1)->orderBy('id', 'ASC')->findAll();
    }

    public function getAllList(): array
    {
        return $this->orderBy('id', 'ASC')->findAll();
    }
}
