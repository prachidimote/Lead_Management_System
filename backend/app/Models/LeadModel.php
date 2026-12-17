<?php

namespace App\Models;

use CodeIgniter\Model;

class LeadModel extends Model
{
    protected $table         = 'leads';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
    protected $allowedFields = [
        'name',
        'country_code',
        'phone',
        'status_id',
        'created_by',
    ];

    /**
     * Returns paginated leads scoped by user role along with status and creator names.
     */
    public function getPaginatedLeads(
        int $userId,
        bool $isAdmin,
        string $search = '',
        ?int $statusId = null,
        int $page = 1,
        int $perPage = 10
    ): array {
        $builder = $this->baseScopedBuilder($userId, $isAdmin, $search, $statusId);

        $totalRecords = (int) $builder->countAllResults(false);
        $totalPages   = $totalRecords > 0 ? (int) ceil($totalRecords / $perPage) : 1;
        $page         = max(1, min($page, $totalPages));
        $offset       = ($page - 1) * $perPage;

        $items = $builder
            ->orderBy('leads.updated_at', 'DESC')
            ->orderBy('leads.id', 'DESC')
            ->limit($perPage, $offset)
            ->get()
            ->getResultArray();

        return [
            'items' => $items,
            'pagination' => [
                'current_page'  => $page,
                'per_page'      => $perPage,
                'total_records' => $totalRecords,
                'total_pages'   => $totalPages,
            ],
        ];
    }

    /**
     * Returns all filtered leads for CSV export (Admin).
     */
    public function getFilteredForExport(string $search = '', ?int $statusId = null): array
    {
        return $this->baseScopedBuilder(0, true, $search, $statusId)
            ->orderBy('leads.id', 'DESC')
            ->get()
            ->getResultArray();
    }

    /**
     * Returns single lead with joined status and creator metadata.
     */
    public function findWithRelations(int $id): ?array
    {
        $row = $this->db->table('leads')
            ->select('leads.*, lead_statuses.name AS status_name, users.name AS creator_name, users.email AS creator_email')
            ->join('lead_statuses', 'lead_statuses.id = leads.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('leads.id', $id)
            ->get()
            ->getRowArray();

        return $row ?: null;
    }

    public function existsDuplicatePhone(string $countryCode, string $phone, ?int $excludeId = null): bool
    {
        $builder = $this->where('country_code', $countryCode)->where('phone', $phone);
        if ($excludeId !== null) {
            $builder->where('id !=', $excludeId);
        }

        return $builder->countAllResults() > 0;
    }

    private function baseScopedBuilder(int $userId, bool $isAdmin, string $search, ?int $statusId)
    {
        $builder = $this->db->table('leads')
            ->select('leads.id, leads.name, leads.country_code, leads.phone, leads.status_id, leads.created_by, leads.created_at, leads.updated_at, lead_statuses.name AS status_name, users.name AS creator_name')
            ->join('lead_statuses', 'lead_statuses.id = leads.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left');

        if (! $isAdmin) {
            $builder->where('leads.created_by', $userId);
        }

        if ($statusId !== null && $statusId > 0) {
            $builder->where('leads.status_id', $statusId);
        }

        $search = trim($search);
        if ($search !== '') {
            $builder->groupStart()
                ->like('leads.name', $search)
                ->orLike('leads.phone', $search)
                ->orLike("CONCAT(leads.country_code, leads.phone)", $search)
                ->groupEnd();
        }

        return $builder;
    }
}
