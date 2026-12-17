<?php

namespace App\Controllers\Api;

use App\Libraries\AuthContext;
use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;

class BaseApiController extends Controller
{
    protected function getJsonBody(): array
    {
        $json = $this->request->getJSON(true);
        if (is_array($json)) {
            return $json;
        }

        $raw     = (string) $this->request->getBody();
        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : [];
    }

    protected function validatePayload(array $data, array $rules, array $messages = []): ?array
    {
        $validation = Services::validation();
        $validation->reset();
        $validation->setRules($rules, $messages);

        if (! $validation->run($data)) {
            return $validation->getErrors();
        }

        return null;
    }

    protected function success(mixed $data = null, string $message = 'Success', int $statusCode = 200): ResponseInterface
    {
        $payload = [
            'status'  => 'success',
            'message' => $message,
        ];

        if ($data !== null) {
            $payload['data'] = $data;
        }

        return $this->response->setStatusCode($statusCode)->setJSON($payload);
    }

    protected function error(string $message, int $statusCode = 400, array $errors = []): ResponseInterface
    {
        $payload = [
            'status'  => 'error',
            'message' => $message,
        ];

        if ($errors !== []) {
            $payload['errors'] = $errors;
        }

        return $this->response->setStatusCode($statusCode)->setJSON($payload);
    }

    protected function currentUser(): array
    {
        return AuthContext::user() ?? [];
    }

    protected function currentUserId(): int
    {
        return AuthContext::id();
    }

    protected function isAdmin(): bool
    {
        return AuthContext::isAdmin();
    }
}
