<?php

namespace App\Controllers\Api;

use App\Models\LeadModel;
use App\Models\LeadStatusModel;
use App\Models\LeadUpdateModel;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Database;

class LeadUpdateController extends BaseApiController
{
    public function index(int $leadId): ResponseInterface
    {
        $leadModel = new LeadModel();
        $lead      = $leadModel->find($leadId);

        if (! $lead) {
            return $this->error('Lead not found.', 404);
        }

        if (! $this->isAdmin() && (int) $lead['created_by'] !== $this->currentUserId()) {
            return $this->error('Forbidden. You can only view updates for your own leads.', 403);
        }

        $updateModel = new LeadUpdateModel();
        $updates     = $updateModel->getHistoryForLead($leadId);

        return $this->success(['updates' => $updates], 'Lead follow-up history fetched.');
    }

    public function create(int $leadId): ResponseInterface
    {
        $leadModel = new LeadModel();
        $lead      = $leadModel->find($leadId);

        if (! $lead) {
            return $this->error('Lead not found.', 404);
        }

        if (! $this->isAdmin() && (int) $lead['created_by'] !== $this->currentUserId()) {
            return $this->error('Forbidden. You can only add updates to your own leads.', 403);
        }

        $data = $this->getJsonBody();
        $normalized = [
            'status_id'             => $data['status_id'] ?? '',
            'message'               => trim((string) ($data['message'] ?? '')),
            'next_interaction_date' => isset($data['next_interaction_date']) && trim((string) $data['next_interaction_date']) !== ''
                ? trim((string) $data['next_interaction_date'])
                : null,
        ];

        $errors = $this->validatePayload($normalized, [
            'status_id'             => 'required|is_natural_no_zero',
            'message'               => 'required|min_length[2]|max_length[2000]',
            'next_interaction_date' => 'permit_empty|valid_date[Y-m-d]',
        ]);

        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $statusId    = (int) $normalized['status_id'];
        $statusModel = new LeadStatusModel();
        $status      = $statusModel->find($statusId);

        if (! $status || (int) $status['is_active'] !== 1) {
            return $this->error('Validation failed.', 422, ['status_id' => 'Selected status is invalid or inactive.']);
        }

        $db          = Database::connect();
        $updateModel = new LeadUpdateModel();
        $now         = date('Y-m-d H:i:s');

        $db->transStart();

        $updateId = $updateModel->insert([
            'lead_id'               => $leadId,
            'status_id'             => $statusId,
            'message'               => $normalized['message'],
            'next_interaction_date' => $normalized['next_interaction_date'],
            'created_by'            => $this->currentUserId(),
            'created_at'            => $now,
        ]);

        $leadModel->update($leadId, [
            'status_id' => $statusId,
        ]);

        $db->transComplete();

        if ($db->transStatus() === false || ! $updateId) {
            return $this->error('Failed to record follow-up update.', 500);
        }

        $updates     = $updateModel->getHistoryForLead($leadId);
        $updatedLead = $leadModel->findWithRelations($leadId);

        return $this->success([
            'updates' => $updates,
            'lead'    => $updatedLead,
        ], 'Follow-up update added successfully.', 201);
    }
}
