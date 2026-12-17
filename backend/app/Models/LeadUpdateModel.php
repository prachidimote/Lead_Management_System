<?php

namespace App\Models;

use CodeIgniter\Model;

class LeadUpdateModel extends Model
{
    protected $table         = 'lead_updates';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $useTimestamps = false;
    protected $allowedFields = [
        'lead_id',
        'status_id',
        'message',
        'next_interaction_date',
        'created_by',
        'created_at',
    ];

    public function getHistoryForLead(int $leadId): array
    {
        return $this->db->table('lead_updates')
            ->select('lead_updates.*, lead_statuses.name AS status_name, users.name AS created_by_name')
            ->join('lead_statuses', 'lead_statuses.id = lead_updates.status_id', 'left')
            ->join('users', 'users.id = lead_updates.created_by', 'left')
            ->where('lead_updates.lead_id', $leadId)
            ->orderBy('lead_updates.created_at', 'DESC')
            ->orderBy('lead_updates.id', 'DESC')
            ->get()
            ->getResultArray();
    }
}
