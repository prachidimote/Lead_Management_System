<?php

namespace App\Controllers\Api;

use App\Models\LeadModel;
use App\Models\LeadStatusModel;
use CodeIgniter\HTTP\ResponseInterface;

class LeadController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $page     = max(1, (int) ($this->request->getGet('page') ?? 1));
        $perPage  = (int) ($this->request->getGet('per_page') ?? 10);
        $perPage  = max(1, min(100, $perPage));
        $search   = (string) ($this->request->getGet('search') ?? '');
        $statusId = $this->request->getGet('status_id');
        $statusId = ($statusId !== null && $statusId !== '') ? (int) $statusId : null;

        $leadModel = new LeadModel();
        $result    = $leadModel->getPaginatedLeads(
            $this->currentUserId(),
            $this->isAdmin(),
            $search,
            $statusId,
            $page,
            $perPage
        );

        return $this->success([
            'leads'      => $result['items'],
            'pagination' => $result['pagination'],
        ], 'Leads fetched.');
    }

    public function show(int $id): ResponseInterface
    {
        $leadModel = new LeadModel();
        $lead      = $leadModel->findWithRelations($id);

        if (! $lead) {
            return $this->error('Lead not found.', 404);
        }

        if (! $this->isAdmin() && (int) $lead['created_by'] !== $this->currentUserId()) {
            return $this->error('Forbidden. You can only view your own leads.', 403);
        }

        return $this->success(['lead' => $lead], 'Lead details fetched.');
    }

    public function create(): ResponseInterface
    {
        $data = $this->getJsonBody();
        $data = $this->normalizeLeadInput($data);

        $errors = $this->validateLeadPayload($data);
        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $statusModel = new LeadStatusModel();
        $status      = $statusModel->find((int) $data['status_id']);
        if (! $status || (int) $status['is_active'] !== 1) {
            return $this->error('Validation failed.', 422, ['status_id' => 'Selected status is invalid or inactive.']);
        }

        $leadModel = new LeadModel();
        if ($leadModel->existsDuplicatePhone($data['country_code'], $data['phone'])) {
            return $this->error('Duplicate lead phone number.', 422, [
                'phone' => 'A lead with this country code and phone number already exists.',
            ]);
        }

        $insertId = $leadModel->insert([
            'name'         => $data['name'],
            'country_code' => $data['country_code'],
            'phone'        => $data['phone'],
            'status_id'    => (int) $data['status_id'],
            'created_by'   => $this->currentUserId(),
        ]);

        if (! $insertId) {
            return $this->error('Failed to create lead.', 500);
        }

        $lead = $leadModel->findWithRelations((int) $insertId);

        return $this->success(['lead' => $lead], 'Lead created successfully.', 201);
    }

    public function update(int $id): ResponseInterface
    {
        $leadModel = new LeadModel();
        $existing  = $leadModel->find($id);

        if (! $existing) {
            return $this->error('Lead not found.', 404);
        }

        if (! $this->isAdmin() && (int) $existing['created_by'] !== $this->currentUserId()) {
            return $this->error('Forbidden. You can only edit your own leads.', 403);
        }

        $data   = $this->normalizeLeadInput($this->getJsonBody());
        $errors = $this->validateLeadPayload($data);
        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $statusId    = (int) $data['status_id'];
        $statusModel = new LeadStatusModel();
        $status      = $statusModel->find($statusId);
        if (! $status || ((int) $status['is_active'] !== 1 && $statusId !== (int) $existing['status_id'])) {
            return $this->error('Validation failed.', 422, ['status_id' => 'Selected status is invalid or inactive.']);
        }

        if ($leadModel->existsDuplicatePhone($data['country_code'], $data['phone'], $id)) {
            return $this->error('Duplicate lead phone number.', 422, [
                'phone' => 'Another lead with this country code and phone number already exists.',
            ]);
        }

        $leadModel->update($id, [
            'name'         => $data['name'],
            'country_code' => $data['country_code'],
            'phone'        => $data['phone'],
            'status_id'    => $statusId,
        ]);

        $lead = $leadModel->findWithRelations($id);

        return $this->success(['lead' => $lead], 'Lead updated successfully.');
    }

    public function delete(int $id): ResponseInterface
    {
        $leadModel = new LeadModel();
        $existing  = $leadModel->find($id);

        if (! $existing) {
            return $this->error('Lead not found.', 404);
        }

        if (! $this->isAdmin() && (int) $existing['created_by'] !== $this->currentUserId()) {
            return $this->error('Forbidden. You can only delete your own leads.', 403);
        }

        $leadModel->delete($id);

        return $this->success(null, 'Lead deleted successfully.');
    }

    public function import(): ResponseInterface
    {
        $file = $this->request->getFile('file');
        if (! $file || ! $file->isValid()) {
            return $this->error('Please upload a valid CSV file.', 422, [
                'file' => 'A valid CSV file is required.',
            ]);
        }

        $ext = strtolower($file->getClientExtension());
        if ($ext !== 'csv') {
            return $this->error('Invalid file type. Only .csv files are supported.', 422, [
                'file' => 'Only .csv files are allowed.',
            ]);
        }

        $handle = fopen($file->getTempName(), 'rb');
        if ($handle === false) {
            return $this->error('Unable to read uploaded CSV file.', 500);
        }

        $headers = fgetcsv($handle);
        if (! is_array($headers) || $headers === []) {
            fclose($handle);
            return $this->error('CSV file is empty or missing header row.', 422);
        }

        // Remove UTF-8 BOM from first column if present
        $headers[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $headers[0]);
        $normalizedHeaders = array_map(static fn ($h) => strtolower(trim((string) $h)), $headers);

        $requiredColumns = ['name', 'country_code', 'phone', 'status'];
        $columnIndexes   = [];
        $missingColumns  = [];

        foreach ($requiredColumns as $col) {
            $idx = array_search($col, $normalizedHeaders, true);
            if ($idx === false) {
                $missingColumns[] = $col;
            } else {
                $columnIndexes[$col] = $idx;
            }
        }

        if ($missingColumns !== []) {
            fclose($handle);
            return $this->error(
                'Missing required CSV column(s): ' . implode(', ', $missingColumns),
                422,
                ['file' => 'Required columns: name, country_code, phone, status']
            );
        }

        $statusModel = new LeadStatusModel();
        $statusMap   = [];
        foreach ($statusModel->getActiveList() as $st) {
            $statusMap[strtolower(trim((string) $st['name']))] = (int) $st['id'];
        }

        $leadModel     = new LeadModel();
        $userId        = $this->currentUserId();
        $insertedCount = 0;
        $failedCount   = 0;
        $totalRows     = 0;
        $rowErrors     = [];
        $seenPhones    = [];
        $rowNumber     = 1; // Header is row 1

        while (($row = fgetcsv($handle)) !== false) {
            $rowNumber++;

            // Skip completely blank lines
            $nonEmpty = array_filter($row, static fn ($v) => trim((string) $v) !== '');
            if ($nonEmpty === []) {
                continue;
            }

            $totalRows++;

            $name        = trim((string) ($row[$columnIndexes['name']] ?? ''));
            $countryCode = trim((string) ($row[$columnIndexes['country_code']] ?? ''));
            $phone       = trim((string) ($row[$columnIndexes['phone']] ?? ''));
            $statusName  = trim((string) ($row[$columnIndexes['status']] ?? ''));

            $rowIssues = [];
            if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 120) {
                $rowIssues[] = 'Name must be between 2 and 120 characters.';
            }
            if (! preg_match('/^\+[0-9]{1,4}$/', $countryCode)) {
                $rowIssues[] = 'Country code must start with + followed by 1 to 4 digits (e.g. +91).';
            }
            if (! preg_match('/^[0-9]{6,15}$/', $phone)) {
                $rowIssues[] = 'Phone must contain 6 to 15 digits.';
            }

            $statusKey = strtolower($statusName);
            $statusId  = $statusMap[$statusKey] ?? null;
            if ($statusId === null) {
                $rowIssues[] = "Unknown or inactive status '{$statusName}'.";
            }

            $phoneKey = $countryCode . '|' . $phone;
            if ($rowIssues === []) {
                if (isset($seenPhones[$phoneKey]) || $leadModel->existsDuplicatePhone($countryCode, $phone)) {
                    $rowIssues[] = "Duplicate phone number ({$countryCode} {$phone}).";
                }
            }

            if ($rowIssues !== []) {
                $failedCount++;
                $rowErrors[] = [
                    'row'     => $rowNumber,
                    'message' => implode(' ', $rowIssues),
                    'data'    => [
                        'name'         => $name,
                        'country_code' => $countryCode,
                        'phone'        => $phone,
                        'status'       => $statusName,
                    ],
                ];
                continue;
            }

            $leadModel->insert([
                'name'         => $name,
                'country_code' => $countryCode,
                'phone'        => $phone,
                'status_id'    => $statusId,
                'created_by'   => $userId,
            ]);

            $seenPhones[$phoneKey] = true;
            $insertedCount++;
        }

        fclose($handle);

        return $this->success([
            'total_rows'     => $totalRows,
            'inserted_count' => $insertedCount,
            'failed_count'   => $failedCount,
            'errors'         => $rowErrors,
        ], 'CSV import completed.');
    }

    public function export(): ResponseInterface
    {
        $search   = (string) ($this->request->getGet('search') ?? '');
        $statusId = $this->request->getGet('status_id');
        $statusId = ($statusId !== null && $statusId !== '') ? (int) $statusId : null;

        $leadModel = new LeadModel();
        $leads     = $leadModel->getFilteredForExport($search, $statusId);

        $stream = fopen('php://temp', 'r+b');
        fputcsv($stream, ['ID', 'Name', 'Country Code', 'Phone', 'Status', 'Created By', 'Created At', 'Updated At']);

        foreach ($leads as $lead) {
            fputcsv($stream, [
                $lead['id'],
                $this->sanitizeCsvCell((string) $lead['name']),
                (string) $lead['country_code'],
                (string) $lead['phone'],
                $this->sanitizeCsvCell((string) ($lead['status_name'] ?? '')),
                $this->sanitizeCsvCell((string) ($lead['creator_name'] ?? '')),
                (string) $lead['created_at'],
                (string) $lead['updated_at'],
            ]);
        }

        rewind($stream);
        $csvContent = stream_get_contents($stream);
        fclose($stream);

        return $this->response
            ->setStatusCode(200)
            ->setHeader('Content-Type', 'text/csv; charset=UTF-8')
            ->setHeader('Content-Disposition', 'attachment; filename="leads_export.csv"')
            ->setBody((string) $csvContent);
    }

    private function normalizeLeadInput(array $data): array
    {
        return [
            'name'         => trim((string) ($data['name'] ?? '')),
            'country_code' => trim((string) ($data['country_code'] ?? '')),
            'phone'        => trim((string) ($data['phone'] ?? '')),
            'status_id'    => $data['status_id'] ?? '',
        ];
    }

    private function validateLeadPayload(array $data): ?array
    {
        return $this->validatePayload(
            $data,
            [
                'name'         => 'required|min_length[2]|max_length[120]',
                'country_code' => 'required|regex_match[/^\+[0-9]{1,4}$/]',
                'phone'        => 'required|regex_match[/^[0-9]{6,15}$/]',
                'status_id'    => 'required|is_natural_no_zero',
            ],
            [
                'country_code' => [
                    'regex_match' => 'Country code must start with + followed by 1 to 4 digits (e.g. +91).',
                ],
                'phone' => [
                    'regex_match' => 'Phone number must contain 6 to 15 digits only.',
                ],
            ]
        );
    }

    private function sanitizeCsvCell(string $value): string
    {
        if ($value !== '' && in_array($value[0], ['=', '@', "\t", "\r"], true)) {
            return "'" . $value;
        }

        return $value;
    }
}
