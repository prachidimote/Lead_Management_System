<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;
use Config\Database;

class DashboardController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $db      = Database::connect();
        $userId  = $this->currentUserId();
        $isAdmin = $this->isAdmin();

        // Total leads (scoped by role)
        $totalBuilder = $db->table('leads');
        if (! $isAdmin) {
            $totalBuilder->where('created_by', $userId);
        }
        $totalLeads = (int) $totalBuilder->countAllResults();

        // Count by status (includes zero-count statuses for consistent UI cards)
        $statusQuery = $db->table('lead_statuses')
            ->select('lead_statuses.id AS status_id, lead_statuses.name AS status_name, lead_statuses.is_active, COUNT(leads.id) AS total', false);

        if ($isAdmin) {
            $statusQuery->join('leads', 'leads.status_id = lead_statuses.id', 'left');
        } else {
            $statusQuery->join(
                'leads',
                'leads.status_id = lead_statuses.id AND leads.created_by = ' . $db->escape($userId),
                'left'
            );
        }

        $statusCounts = $statusQuery
            ->groupBy('lead_statuses.id, lead_statuses.name, lead_statuses.is_active')
            ->orderBy('lead_statuses.id', 'ASC')
            ->get()
            ->getResultArray();

        foreach ($statusCounts as &$row) {
            $row['status_id'] = (int) $row['status_id'];
            $row['is_active'] = (int) $row['is_active'];
            $row['total']     = (int) $row['total'];
        }
        unset($row);

        // Upcoming follow-ups (today or future)
        $today            = date('Y-m-d');
        $followUpsBuilder = $db->table('lead_updates')
            ->select('lead_updates.id, lead_updates.lead_id, lead_updates.message, lead_updates.next_interaction_date, lead_updates.created_at, leads.name AS lead_name, leads.country_code, leads.phone, lead_statuses.name AS status_name, users.name AS creator_name')
            ->join('leads', 'leads.id = lead_updates.lead_id', 'inner')
            ->join('lead_statuses', 'lead_statuses.id = lead_updates.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left')
            ->where('lead_updates.next_interaction_date IS NOT NULL', null, false)
            ->where('lead_updates.next_interaction_date >=', $today);

        if (! $isAdmin) {
            $followUpsBuilder->where('leads.created_by', $userId);
        }

        $upcomingFollowUps = $followUpsBuilder
            ->orderBy('lead_updates.next_interaction_date', 'ASC')
            ->orderBy('lead_updates.id', 'DESC')
            ->limit(10)
            ->get()
            ->getResultArray();

        // Recently added or updated leads
        $recentBuilder = $db->table('leads')
            ->select('leads.id, leads.name, leads.country_code, leads.phone, leads.status_id, leads.created_by, leads.created_at, leads.updated_at, lead_statuses.name AS status_name, users.name AS creator_name')
            ->join('lead_statuses', 'lead_statuses.id = leads.status_id', 'left')
            ->join('users', 'users.id = leads.created_by', 'left');

        if (! $isAdmin) {
            $recentBuilder->where('leads.created_by', $userId);
        }

        $recentLeads = $recentBuilder
            ->orderBy('leads.updated_at', 'DESC')
            ->orderBy('leads.id', 'DESC')
            ->limit(10)
            ->get()
            ->getResultArray();

        return $this->success([
            'total_leads'         => $totalLeads,
            'status_counts'       => $statusCounts,
            'upcoming_follow_ups' => $upcomingFollowUps,
            'recent_leads'        => $recentLeads,
        ], 'Dashboard statistics fetched.');
    }
}
