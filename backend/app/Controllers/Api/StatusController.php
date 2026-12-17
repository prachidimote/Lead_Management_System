<?php

namespace App\Controllers\Api;

use App\Models\LeadStatusModel;
use CodeIgniter\HTTP\ResponseInterface;

class StatusController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $includeInactive = $this->isAdmin() && $this->request->getGet('include_inactive') === '1';

        $statusModel = new LeadStatusModel();
        $statuses    = $includeInactive ? $statusModel->getAllList() : $statusModel->getActiveList();

        return $this->success(['statuses' => $statuses], 'Statuses fetched.');
    }

    public function create(): ResponseInterface
    {
        $data = $this->getJsonBody();
        $name = trim((string) ($data['name'] ?? ''));

        $errors = $this->validatePayload(['name' => $name], [
            'name' => 'required|min_length[2]|max_length[60]',
        ]);

        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $statusModel = new LeadStatusModel();
        if ($statusModel->where('LOWER(name)', strtolower($name))->first() !== null) {
            return $this->error('Validation failed.', 422, ['name' => 'Status name already exists.']);
        }

        $insertId = $statusModel->insert([
            'name'      => $name,
            'is_active' => 1,
        ]);

        $status = $statusModel->find((int) $insertId);

        return $this->success(['status' => $status], 'Status created successfully.', 201);
    }

    public function update(int $id): ResponseInterface
    {
        $statusModel = new LeadStatusModel();
        $existing    = $statusModel->find($id);

        if (! $existing) {
            return $this->error('Status not found.', 404);
        }

        $data = $this->getJsonBody();
        $name = trim((string) ($data['name'] ?? ''));

        $errors = $this->validatePayload(['name' => $name], [
            'name' => 'required|min_length[2]|max_length[60]',
        ]);

        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $duplicate = $statusModel
            ->where('LOWER(name)', strtolower($name))
            ->where('id !=', $id)
            ->first();

        if ($duplicate !== null) {
            return $this->error('Validation failed.', 422, ['name' => 'Another status already uses this name.']);
        }

        $statusModel->update($id, ['name' => $name]);
        $status = $statusModel->find($id);

        return $this->success(['status' => $status], 'Status updated successfully.');
    }

    public function toggleStatus(int $id): ResponseInterface
    {
        $statusModel = new LeadStatusModel();
        $existing    = $statusModel->find($id);

        if (! $existing) {
            return $this->error('Status not found.', 404);
        }

        $data      = $this->getJsonBody();
        $newStatus = array_key_exists('is_active', $data)
            ? (int) (bool) $data['is_active']
            : ((int) $existing['is_active'] === 1 ? 0 : 1);

        $statusModel->update($id, ['is_active' => $newStatus]);
        $status = $statusModel->find($id);

        return $this->success(['status' => $status], $newStatus === 1 ? 'Status activated.' : 'Status deactivated.');
    }
}
